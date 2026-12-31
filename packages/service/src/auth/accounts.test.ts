import { RESEND_PORT } from "../test-support/accounts-env.test-utils.ts";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { createRouterClient, ORPCError } from "@orpc/server";
import { getDb, getVaultDb } from "@repo/db/drizzle-client";
import { accessKey } from "@repo/db/drizzle-schema";
import { session, user } from "@repo/db/drizzle-schema-auth";
import { vaultFile } from "@repo/db/drizzle-schema-vault";
import { pushDatabases } from "@repo/db/push-databases";
import { deleteVaultDatabase } from "@repo/db/vault-databases";
import { applySetCookies } from "better-auth/cookies";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { createORPCContext } from "../orpc.ts";
import { appRouter } from "../root-router.ts";
import { authFetch, ORIGIN } from "../test-support/auth-requests.test-utils.ts";
import { connectSignedOut } from "../test-support/connector-grants.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { startFakeResend } from "../test-support/fake-resend.test-utils.ts";
import { createNote, deleteNote } from "../vault/notes.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

const ADA = "ada@example.com";

const BO = "bo@example.com";

const CY = "cy@example.com";

const DI = "di@example.com";

const post = async (path: string, body: Record<string, string>, cookie = "") =>
  await authFetch(path, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", cookie, origin: ORIGIN },
    method: "POST",
  });

const siteOf = (cookie: string) =>
  createRouterClient(appRouter, {
    context: async () => await createORPCContext({ headers: new Headers({ cookie }) }),
  });

const idOf = async (email: string) => {
  const [found] = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email));
  assert.ok(found);

  return found.id;
};

describe("a site with accounts", () => {
  startFromEmptyDatabase();

  let resend: Awaited<ReturnType<typeof startFakeResend>>;

  before(async () => {
    await pushDatabases();
    resend = await startFakeResend(RESEND_PORT);
  });

  after(async () => {
    await resend.close();
  });

  const codeFor = async (email: string) => {
    const sent = await post("/email-otp/send-verification-otp", { email, type: "sign-in" });
    assert.strictEqual(sent.status, 200);

    for (let tries = 0; tries < 100; tries += 1) {
      const code = resend.takeCode(email);

      if (code !== null) {
        return code;
      }

      // oxlint-disable-next-line no-await-in-loop -- the email goes out after the answer
      await sleep(20);
    }

    return assert.fail(`No code came for ${email}`);
  };

  const signIn = async (email: string, picked: Record<string, string> = {}) => {
    const body = { email, otp: await codeFor(email), ...picked };
    const response = await post("/sign-in/email-otp", body);
    assert.strictEqual(response.status, 200);
    const headers = new Headers();
    applySetCookies(headers, response.headers.getSetCookie());

    return headers.get("cookie") ?? "";
  };

  it("gives each address one account, and takes a code once", async () => {
    const code = await codeFor(ADA);
    const wrong = await post("/sign-in/email-otp", { email: ADA, otp: "00000000" });
    assert.strictEqual(wrong.status, 400);

    const first = await post("/sign-in/email-otp", { email: ADA, otp: code, username: "ada" });
    assert.strictEqual(first.status, 200);
    const again = await post("/sign-in/email-otp", { email: ADA, otp: code });
    assert.strictEqual(again.status, 400);

    await signIn(ADA);
    assert.strictEqual(await getDb().$count(user), 1);
  });

  it("has a new person pick a free username, with one code for every try", async () => {
    const otp = await codeFor(CY);

    const refusalOf = async (path: string, body: Record<string, string>) => {
      const response = await post(path, { email: CY, otp, ...body });
      assert.ok(!response.ok);

      return z.object({ code: z.string() }).parse(await response.json()).code;
    };

    const isNew = await refusalOf("/email-otp/check-verification-otp", { type: "sign-in" });
    assert.strictEqual(isNew, "USER_NOT_FOUND");

    for (const [username, code] of [
      ["Ada", "USERNAME_TAKEN"],
      ["cy", "USERNAME_REFUSED"],
      ["template", "USERNAME_REFUSED"],
      ["../cyd", "USERNAME_REFUSED"],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one try after another
      assert.strictEqual(await refusalOf("/sign-in/email-otp", { username }), code);
    }

    const made = await post("/sign-in/email-otp", { email: CY, otp, username: " Cyd " });
    assert.strictEqual(made.status, 200);
    assert.strictEqual(await idOf(CY), "cyd");
  });

  it("makes no account without a username, or for whom the site isn't open", async () => {
    const nameless = await post("/sign-in/email-otp", { email: DI, otp: await codeFor(DI) });
    assert.strictEqual(nameless.status, 400);
    assert.partialDeepStrictEqual(await nameless.json(), { code: "USERNAME_NEEDED" });

    const stranger = "stranger@example.com";
    const body = { email: stranger, otp: await codeFor(stranger), username: "stranger" };
    const refused = await post("/sign-in/email-otp", body);
    assert.strictEqual(refused.status, 403);
    assert.partialDeepStrictEqual(await refused.json(), { code: "SIGN_UP_CLOSED" });
    assert.strictEqual(await getDb().$count(user, eq(user.email, stranger)), 0);
  });

  it("has no owner's password", async () => {
    const response = await post("/sign-in/owner", { password: "" });

    assert.strictEqual(response.status, 404);
  });

  it("goes on to what an assistant asked for", async () => {
    const response = await post("/sign-in/email-otp", {
      email: ADA,
      oauth_query: await connectSignedOut("Claude"),
      otp: await codeFor(ADA),
    });

    assert.strictEqual(response.status, 200);
    const { url } = z.object({ url: z.string() }).parse(await response.json());
    assert.match(url, /\/connect\?/u);
  });

  it("keeps each person's vault, keys and count to themselves", async () => {
    const [ada, bo] = [await signIn(ADA), await signIn(BO, { username: "bobby" })];
    await createNote(await idOf(ADA), "Diary.md", "Mine");
    await siteOf(ada).vault.keys.create({ kind: "vault", name: "Ada's agent" });

    const [hers, theirs] = [await siteOf(ada).vault.overview(), await siteOf(bo).vault.overview()];

    assert.partialDeepStrictEqual(hers, { account: { email: ADA, username: "ada" }, files: 1 });
    assert.strictEqual(hers.keys.length, 1);
    assert.partialDeepStrictEqual(theirs, { account: { username: "bobby" }, files: 0, keys: [] });

    assert.strictEqual(await getVaultDb(await idOf(ADA)).$count(vaultFile), 1);
    assert.strictEqual(await getVaultDb(await idOf(BO)).$count(vaultFile), 0);

    const [key] = hers.keys;
    await siteOf(bo).vault.keys.delete({ id: key?.id ?? "" });
    assert.strictEqual(await getDb().$count(accessKey), 1);
  });

  it("holds an account to 1 GB, and lets a full one delete", async () => {
    await signIn(BO);
    const userId = await idOf(BO);

    await createNote(userId, "Big.md", "big");

    const theirs = getVaultDb(userId);
    await theirs.update(vaultFile).set({ bytes: 999_999_500 }).where(eq(vaultFile.path, "Big.md"));

    await assert.rejects(createNote(userId, "More.md", "more"), /Your vault is full/u);
    assert.strictEqual(await theirs.$count(vaultFile, eq(vaultFile.path, "More.md")), 0);

    await deleteNote(userId, "Big.md");
    await createNote(userId, "More.md", "more");
  });

  it("gives whoever has no database one as the site is deployed, and leaves the others' alone", async () => {
    await signIn(ADA);
    const [ada, bo] = [await idOf(ADA), await idOf(BO)];
    await deleteVaultDatabase(bo);
    await assert.rejects(getVaultDb(bo).$count(vaultFile));

    await pushDatabases();

    assert.strictEqual(await getVaultDb(bo).$count(vaultFile), 0);
    assert.strictEqual(await getVaultDb(ada).$count(vaultFile), 1);
  });

  it("deletes an account with everything in it, and nobody else's, soon after a sign-in", async () => {
    const cookie = await signIn(ADA);
    const id = await idOf(ADA);

    const signedInAt = async (at: Date) => {
      await getDb().update(session).set({ createdAt: at }).where(eq(session.userId, id));
    };

    await signedInAt(new Date(Date.now() - 2 * DAY_MS));
    const stale = await post("/delete-user", {}, cookie);
    assert.strictEqual(stale.status, 400);
    assert.partialDeepStrictEqual(await stale.json(), { code: "SESSION_EXPIRED" });

    await signedInAt(new Date());
    const deleted = await post("/delete-user", {}, cookie);
    assert.strictEqual(deleted.status, 200);

    await assert.rejects(getVaultDb(id).$count(vaultFile));
    assert.strictEqual(await getDb().$count(accessKey, eq(accessKey.userId, id)), 0);
    await assert.rejects(siteOf(cookie).vault.overview(), ORPCError);
    assert.strictEqual(await getDb().$count(user, eq(user.email, ADA)), 0);
    assert.strictEqual(await getVaultDb(await idOf(BO)).$count(vaultFile), 0);
  });
});
