import { agentDeletedAccountSession } from "@repo/db/agent-schema";
import { session, user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { beforeEach, describe, it, mock } from "node:test";

import { runAgentCron } from "../eve/agent-cron.ts";
import { sendToAgent } from "../agent/agent-sessions.ts";
import type { AgentRuntime } from "../agent/runtime.ts";
import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import type { FakeAgentPlatform } from "../test-support/fake-agent-platform.test-utils.ts";

import {
  cookieHeaderOf,
  mintCode,
  mintSignInCode,
  readCode,
  sessionOf,
  signInPhone,
  signUp,
  signUpUser,
  userIdOf,
} from "../test-support/auth-requests.test-utils.ts";
import { deleteAccountUnderSession } from "./delete-account.ts";

const mailedCode = async (cookie: string) => {
  const signedIn = await sessionOf({ cookie });

  return signedIn === null ? "000000" : await mintSignInCode(signedIn.user.email);
};

const deleteUnder = async (
  cookie: string,
  accountId: string,
  { code, runtime = null }: { code?: string; runtime?: AgentRuntime | null } = {},
) =>
  await deleteAccountUnderSession(runtime, {
    accountId,
    code: code ?? (await mailedCode(cookie)),
    headers: new Headers({ cookie }),
  });

const userExists = async (userId: string) => {
  const rows = await db.select({ id: user.id }).from(user).where(eq(user.id, userId));

  return rows.length > 0;
};

const sessionsOf = async (userId: string) =>
  await db.select().from(session).where(eq(session.userId, userId));

const keptSessionsOf = async (accountId: string) => {
  const rows = await db
    .select({ eveSessionId: agentDeletedAccountSession.eveSessionId })
    .from(agentDeletedAccountSession)
    .where(eq(agentDeletedAccountSession.accountId, accountId));

  return rows.map(({ eveSessionId }) => eveSessionId);
};

dbSuite("deleting the account", () => {
  it("asks for a mailed code, and deletes the account and every session it held", async () => {
    const email = "delete-from-app@example.test";
    const { cookie } = await signUpUser(email);
    const laptop = await signInPhone(email);
    const phone = await signInPhone(email);
    const userId = await userIdOf(cookie);

    assert.strictEqual(await deleteUnder(laptop, userId), "deleted");

    assert.strictEqual(await userExists(userId), false);

    for (const signedIn of [cookie, laptop, phone]) {
      assert.strictEqual(await sessionOf({ cookie: signedIn }), null);
    }

    assert.deepStrictEqual(await sessionsOf(userId), []);
  });

  it("keeps the invite spent, and forgets who spent it", async () => {
    await mintCode("INVITE-FORGOTTEN");

    const signedUp = await signUp({
      code: await mintSignInCode("Forgotten@Example.test"),
      email: "Forgotten@Example.test",
      inviteCode: "INVITE-FORGOTTEN",
      name: "Forgotten",
    });

    assert.strictEqual(signedUp.status, 200);
    const cookie = cookieHeaderOf(signedUp);

    assert.strictEqual(await deleteUnder(cookie, await userIdOf(cookie)), "deleted");

    const row = await readCode("INVITE-FORGOTTEN");
    assert.strictEqual(row?.redeemedBy, null);
    assert.notStrictEqual(row?.redeemedAt, null);
  });

  it("refuses a wrong code, and deletes nothing", async () => {
    const email = "delete-wrong-code@example.test";
    const { cookie } = await signUpUser(email);
    const phone = await signInPhone(email);
    const userId = await userIdOf(cookie);
    const mailed = await mintSignInCode(email);
    const wrong = mailed === "000000" ? "111111" : "000000";

    assert.strictEqual(await deleteUnder(phone, userId, { code: wrong }), "invalid-credentials");

    assert.strictEqual(await userExists(userId), true);
    assert.notStrictEqual(await sessionOf({ cookie: phone }), null);
    const sessions = await sessionsOf(userId);
    assert.strictEqual(sessions.length, 2);
  });

  it("answers signed-out for a session that has already ended", async () => {
    assert.strictEqual(await deleteUnder("nothing=here", "nobody"), "signed-out");
  });

  describe("with conversations", () => {
    let platform: FakeAgentPlatform;
    let runtime: AgentRuntime;

    beforeEach(() => {
      platform = createFakeAgentPlatform();
      ({ runtime } = fakeAgentRuntime(platform));
    });

    const twoConversations = async (email: string) => {
      const { cookie } = await signUpUser(email);
      const accountId = await userIdOf(cookie);
      const sessions: string[] = [];

      for (const text of ["Hello", "Hi again"]) {
        const { threadId } = await sendToAgent(runtime, accountId, { text });
        sessions.push(platform.sessionFor(threadId, 1) ?? "");
      }

      await platform.turnsSettled();

      return { accountId, cookie, sessions };
    };

    it("ends the agent's session of every conversation as the account goes", async () => {
      const { accountId, cookie, sessions } = await twoConversations("delete-agent@example.test");

      assert.strictEqual(await deleteUnder(cookie, accountId, { runtime }), "deleted");

      assert.deepStrictEqual(
        sessions.map((id) => platform.session(id).ended),
        [true, true],
      );
      assert.deepStrictEqual(await keptSessionsOf(accountId), []);
    });

    it("leaves a session whose end fails to the agent's cron, which ends it", async () => {
      const { accountId, cookie, sessions } = await twoConversations(
        "delete-agent-away@example.test",
      );

      const [away = "", reached = ""] = sessions;

      const eveAway: AgentRuntime = {
        ...runtime,
        platform: {
          ...platform,
          end: async (caller, sessionId) => {
            if (sessionId === away) {
              throw new Error("eve is away");
            }

            return await platform.end(caller, sessionId);
          },
        },
      };

      const logged = mock.method(console, "error");

      assert.strictEqual(await deleteUnder(cookie, accountId, { runtime: eveAway }), "deleted");
      assert.partialDeepStrictEqual(
        logged.mock.calls.map((call) => call.arguments),
        [[{ event: "agent-session-end-failed" }]],
      );
      logged.mock.restore();
      assert.strictEqual(platform.session(reached).ended, true);
      assert.strictEqual(platform.session(away).ended, false);
      assert.deepStrictEqual(await keptSessionsOf(accountId), [away]);

      assert.partialDeepStrictEqual(await runAgentCron(runtime), {
        sessions: { ended: 1, failed: 0, kept: 0 },
      });
      assert.strictEqual(platform.session(away).ended, true);
      assert.deepStrictEqual(await keptSessionsOf(accountId), []);
    });
  });
});
