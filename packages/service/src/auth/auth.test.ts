import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createRouterClient, ORPCError } from "@orpc/server";
import { getSiteDb, getVaultDb } from "@repo/db/drizzle-client";
import { accessKey } from "@repo/db/drizzle-schema-site";
import { session, user } from "@repo/db/drizzle-schema-auth";
import { vaultFile } from "@repo/db/drizzle-schema-vault";
import { pushDatabases } from "@repo/db/push-databases";
import { deleteVaultDatabase } from "@repo/db/vault-databases";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { createORPCContext } from "../orpc.ts";
import { appRouter } from "../root-router.ts";
import {
  ADA,
  authPost,
  BOB,
  CALLER_IP_HEADER,
  codeFor,
  personId,
  signIn,
} from "../test-support/auth-requests.test-utils.ts";
import { connectSignedOut } from "../test-support/connector-grants.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { createNote, deleteNote } from "../vault/notes.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

const CYD = "cyd@example.com";

const DEE = "dee@example.com";

const SIGN_IN_PATH = "/sign-in/email-otp";

const TRIES = 10;

const siteOf = (cookie: string) =>
  createRouterClient(appRouter, {
    context: async () => await createORPCContext({ headers: new Headers({ cookie }) }),
  });

const guess = async (attempt: number) => {
  const body = { email: `${String(attempt)}@example.com`, otp: "00000000" };
  const response = await authPost(SIGN_IN_PATH, body, { [CALLER_IP_HEADER]: "203.0.113.9" });

  return response.status;
};

describe("an account", () => {
  startFromEmptyDatabase();

  it("gives each address one account, and takes a code once", async () => {
    const code = await codeFor(ADA);
    const wrong = await authPost(SIGN_IN_PATH, { email: ADA, otp: "00000000" });
    assert.strictEqual(wrong.status, 400);

    const first = await authPost(SIGN_IN_PATH, { email: ADA, otp: code, username: "ada" });
    assert.strictEqual(first.status, 200);
    const again = await authPost(SIGN_IN_PATH, { email: ADA, otp: code });
    assert.strictEqual(again.status, 400);

    await signIn(ADA);
    assert.strictEqual(await getSiteDb().$count(user), 1);
  });

  it("has a new person pick a free username, with one code for every try", async () => {
    const otp = await codeFor(CYD);

    const refusalOf = async (path: string, body: Record<string, string>) => {
      const response = await authPost(path, { email: CYD, otp, ...body });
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
      assert.strictEqual(await refusalOf(SIGN_IN_PATH, { username }), code);
    }

    const made = await authPost(SIGN_IN_PATH, { email: CYD, otp, username: " Cyd " });
    assert.strictEqual(made.status, 200);
    assert.strictEqual(await personId(CYD), "cyd");
  });

  it("makes no account without a username, or for whom the site isn't open", async () => {
    const nameless = await authPost(SIGN_IN_PATH, { email: DEE, otp: await codeFor(DEE) });
    assert.strictEqual(nameless.status, 400);
    assert.partialDeepStrictEqual(await nameless.json(), { code: "USERNAME_NEEDED" });

    const stranger = "stranger@example.com";
    const body = { email: stranger, otp: await codeFor(stranger), username: "stranger" };
    const refused = await authPost(SIGN_IN_PATH, body);
    assert.strictEqual(refused.status, 403);
    assert.partialDeepStrictEqual(await refused.json(), { code: "SIGN_UP_CLOSED" });
    assert.strictEqual(await getSiteDb().$count(user, eq(user.email, stranger)), 0);
  });

  it("isn't signed in to by a page of another site", async () => {
    const response = await authPost(
      SIGN_IN_PATH,
      { email: ADA, otp: await codeFor(ADA) },
      { cookie: "any=1", origin: "https://elsewhere.example" },
    );

    assert.strictEqual(response.status, 403);
  });

  it("is guessed at ten times a minute from one address, whoever's it is", async () => {
    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      // oxlint-disable-next-line no-await-in-loop -- the tenth try is counted after the ninth
      assert.strictEqual(await guess(attempt), 400);
    }

    assert.strictEqual(await guess(TRIES), 429);
  });

  it("goes on to what an assistant asked for", async () => {
    const response = await authPost(SIGN_IN_PATH, {
      email: ADA,
      oauth_query: await connectSignedOut("Claude"),
      otp: await codeFor(ADA),
    });

    assert.strictEqual(response.status, 200);
    const { url } = z.object({ url: z.string() }).parse(await response.json());
    assert.match(url, /\/connect\?/u);
  });

  it("keeps each person's vault, keys and count to themselves", async () => {
    const [ada, bob] = [await signIn(ADA), await signIn(BOB)];
    await createNote(await personId(ADA), "Diary.md", "Mine");
    await siteOf(ada).vault.keys.create({ kind: "vault", name: "Ada's agent" });

    const [hers, theirs] = [await siteOf(ada).vault.overview(), await siteOf(bob).vault.overview()];

    assert.partialDeepStrictEqual(hers, { account: { email: ADA, username: "ada" }, files: 1 });
    assert.strictEqual(hers.keys.length, 1);
    assert.partialDeepStrictEqual(theirs, { account: { username: "bob" }, files: 0, keys: [] });

    assert.strictEqual(await getVaultDb(await personId(ADA)).$count(vaultFile), 1);
    assert.strictEqual(await getVaultDb(await personId(BOB)).$count(vaultFile), 0);

    const [key] = hers.keys;
    await siteOf(bob).vault.keys.delete({ id: key?.id ?? "" });
    assert.strictEqual(await getSiteDb().$count(accessKey), 1);
  });

  it("holds an account to 1 GB, and lets a full one delete", async () => {
    await signIn(BOB);
    const userId = await personId(BOB);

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
    const [ada, bob] = [await personId(ADA), await personId(BOB)];
    await deleteVaultDatabase(bob);
    await assert.rejects(getVaultDb(bob).$count(vaultFile));

    await pushDatabases();

    assert.strictEqual(await getVaultDb(bob).$count(vaultFile), 0);
    assert.strictEqual(await getVaultDb(ada).$count(vaultFile), 1);
  });

  it("deletes an account with everything in it, and nobody else's, soon after a sign-in", async () => {
    const cookie = await signIn(ADA);
    const id = await personId(ADA);

    const signedInAt = async (at: Date) => {
      await getSiteDb().update(session).set({ createdAt: at }).where(eq(session.userId, id));
    };

    await signedInAt(new Date(Date.now() - 2 * DAY_MS));
    const stale = await authPost("/delete-user", {}, { cookie });
    assert.strictEqual(stale.status, 400);
    assert.partialDeepStrictEqual(await stale.json(), { code: "SESSION_EXPIRED" });

    await signedInAt(new Date());
    const deleted = await authPost("/delete-user", {}, { cookie });
    assert.strictEqual(deleted.status, 200);

    await assert.rejects(getVaultDb(id).$count(vaultFile));
    assert.strictEqual(await getSiteDb().$count(accessKey, eq(accessKey.userId, id)), 0);
    await assert.rejects(siteOf(cookie).vault.overview(), ORPCError);
    assert.strictEqual(await getSiteDb().$count(user, eq(user.email, ADA)), 0);
    assert.strictEqual(await getVaultDb(await personId(BOB)).$count(vaultFile), 0);
  });
});
