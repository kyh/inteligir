import { randomUUID } from "node:crypto";

import { EXTENSION_ORIGIN } from "@repo/contract/extension/extension-identity";
import { PHONE_ORIGIN } from "@repo/contract/origin";
import { session } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { and, eq, gt } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  authPost,
  BROWSER_USER_AGENT,
  cookieHeaderOf,
  ORIGIN,
  PHONE_USER_AGENT,
  sessionOf,
  sessionTokenOf,
  signInPhone,
  signInWithCode,
  signUpUser,
  userIdOf,
} from "../test-support/auth-requests.test-utils.ts";
import { getAuth } from "./auth.ts";
import {
  deviceNameOf,
  listSessionDevices,
  MAX_SESSIONS_PER_ACCOUNT,
  revokeSessionDevice,
} from "./session-devices.ts";

const DAY_MS = 86_400_000;

const liveSessionsOf = async (userId: string) =>
  await db
    .select({ id: session.id, token: session.token })
    .from(session)
    .where(and(eq(session.userId, userId), gt(session.expiresAt, new Date())));

const extensionHeaders = (cookie: string) => ({
  authorization: `Bearer ${sessionTokenOf(cookie)}`,
});

const phoneHeaders = (cookie: string) => ({ cookie, "expo-origin": PHONE_ORIGIN });

const sessionIdOf = async (cookie: string) => {
  const found = await sessionOf({ cookie });

  if (found === null) {
    throw new Error("no session for that cookie");
  }

  return found.session.id;
};

const adapter = async () => {
  const context = await getAuth().$context;

  return context.internalAdapter;
};

dbSuite("Better Auth's routes for every device", () => {
  it("answers a sign-in with its cookie and no token a script could read", async () => {
    const email = "routes-token@example.test";
    await signUpUser(email);

    const callers: readonly Record<string, string>[] = [
      { origin: ORIGIN },
      { "expo-origin": PHONE_ORIGIN },
    ];

    for (const headers of callers) {
      const signedIn = await signInWithCode(email, headers);
      assert.strictEqual(signedIn.status, 200);
      assert.strictEqual(signedIn.headers.get("set-auth-token"), null);
      assert.strictEqual(signedIn.headers.get("access-control-expose-headers"), null);
      assert.ok(cookieHeaderOf(signedIn).includes("session_token="));
    }
  });

  it("trusts the phone's origin, and no extension's", async () => {
    const email = "routes-origins@example.test";
    const { cookie } = await signUpUser(email);

    const refused = await signInWithCode(email, { origin: EXTENSION_ORIGIN });

    assert.strictEqual(refused.status, 403);
    const keptOut = await authPost("/sign-out", { cookie, origin: EXTENSION_ORIGIN });
    assert.strictEqual(keptOut.status, 403);
    assert.strictEqual(keptOut.headers.get("clear-site-data"), null);
    const accountId = await userIdOf(cookie);
    const live = await liveSessionsOf(accountId);
    assert.strictEqual(live.length, 1);

    const signedOut = await authPost("/sign-out", { cookie, origin: ORIGIN });
    assert.strictEqual(signedOut.status, 200);
    assert.strictEqual(signedOut.headers.get("clear-site-data"), '"cache"');
    assert.deepStrictEqual(await liveSessionsOf(accountId), []);

    const phone = await signInWithCode(email, {
      cookie: await signInPhone(email),
      "expo-origin": PHONE_ORIGIN,
    });

    assert.strictEqual(phone.status, 200);
  });

  it("reads the extension's bearer as the browser's session", async () => {
    const { cookie } = await signUpUser("routes-bearer@example.test");
    const asBearer = await sessionOf(extensionHeaders(cookie));
    assert.strictEqual(asBearer?.user.email, "routes-bearer@example.test");
  });

  it("keeps a sign-in sixty days", async () => {
    const { cookie } = await signUpUser("routes-sixty@example.test");

    const [row] = await db
      .select({ createdAt: session.createdAt, expiresAt: session.expiresAt })
      .from(session)
      .where(eq(session.userId, await userIdOf(cookie)));

    assert.ok((row?.expiresAt.getTime() ?? 0) - (row?.createdAt.getTime() ?? 0) > 59 * DAY_MS);
  });
});

dbSuite("the account's devices, its sessions", () => {
  it("lists each by the device it signed in from, marks the one asking, and names no token", async () => {
    const email = "devices-list@example.test";
    const { cookie } = await signUpUser(email);
    const phoneCookie = await signInPhone(email);
    const accountId = await userIdOf(cookie);
    const devices = await listSessionDevices(accountId, await sessionIdOf(phoneCookie));
    assert.deepStrictEqual(
      devices.map(({ current, name }) => ({ current, name })),
      [
        { current: false, name: "Chrome on Mac" },
        { current: true, name: "iPhone" },
      ],
    );

    for (const device of devices) {
      assert.deepStrictEqual(Object.keys(device).toSorted(), [
        "createdAt",
        "current",
        "id",
        "lastSeenAt",
        "name",
      ]);
    }

    const listed = JSON.stringify(devices);

    for (const { token } of await liveSessionsOf(accountId)) {
      assert.ok(!listed.includes(token));
    }
  });

  it("ends one by its id, and its next read is refused", async () => {
    const email = "devices-revoke@example.test";
    const { cookie } = await signUpUser(email);
    const phoneCookie = await signInPhone(email);
    const accountId = await userIdOf(cookie);
    const listed = await listSessionDevices(accountId, await sessionIdOf(cookie));
    const phoneRow = listed.find(({ current }) => !current);

    if (phoneRow === undefined) {
      throw new Error("no phone session listed");
    }

    assert.strictEqual(
      await revokeSessionDevice(await adapter(), { id: phoneRow.id, userId: accountId }),
      true,
    );
    assert.strictEqual(await sessionOf(phoneHeaders(phoneCookie)), null);
    const after = await listSessionDevices(accountId, await sessionIdOf(cookie));
    assert.ok(!after.map(({ id }) => id).includes(phoneRow.id));
  });

  it("ends no other account's session", async () => {
    const alice = await signUpUser("devices-alice@example.test");
    const mallory = await signUpUser("devices-mallory@example.test");
    const [alicesSession] = await liveSessionsOf(await userIdOf(alice.cookie));
    assert.strictEqual(
      await revokeSessionDevice(await adapter(), {
        id: alicesSession?.id ?? "",
        userId: await userIdOf(mallory.cookie),
      }),
      false,
    );
    assert.notStrictEqual(await sessionOf({ cookie: alice.cookie }), null);
  });

  it("ends the longest unused at a sign-in past the cap", async () => {
    const email = "devices-cap@example.test";
    const { cookie } = await signUpUser(email);
    const accountId = await userIdOf(cookie);
    const now = Date.now();
    await db.insert(session).values(
      Array.from({ length: MAX_SESSIONS_PER_ACCOUNT - 1 }, (_, index) => ({
        createdAt: new Date(now + index + 1),
        expiresAt: new Date(now + DAY_MS),
        id: `cap-session-${String(index)}`,
        token: `cap-token-${String(index)}-${randomUUID()}`,
        updatedAt: new Date(now + index + 1),
        userAgent: BROWSER_USER_AGENT,
        userId: accountId,
      })),
    );
    const kept = await liveSessionsOf(accountId);
    assert.strictEqual(kept.length, MAX_SESSIONS_PER_ACCOUNT);

    await signInPhone(email);
    const live = await liveSessionsOf(accountId);
    assert.strictEqual(live.length, MAX_SESSIONS_PER_ACCOUNT);
    assert.ok(live.map(({ id }) => id).includes("cap-session-0"));
    assert.strictEqual(await sessionOf({ cookie }), null);
  });
});

describe("a session's name", () => {
  it("is read from the user agent it signed in with", () => {
    assert.strictEqual(deviceNameOf(PHONE_USER_AGENT), "iPhone");
    assert.strictEqual(
      deviceNameOf("inteligir-command/0.7.0 (Linux)"),
      "The inteligir command on Linux",
    );
    assert.strictEqual(deviceNameOf(BROWSER_USER_AGENT), "Chrome on Mac");
    assert.strictEqual(
      deviceNameOf(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)",
      ),
      "Mac app",
    );
    assert.strictEqual(
      deviceNameOf(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
      ),
      "Safari on Mac",
    );
    assert.strictEqual(
      deviceNameOf(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0",
      ),
      "Edge on Windows",
    );
    assert.strictEqual(
      deviceNameOf(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
      ),
      "Safari on iPhone",
    );
    assert.strictEqual(deviceNameOf(null), "Unknown device");
  });
});
