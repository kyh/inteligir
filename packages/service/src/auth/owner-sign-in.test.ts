import assert from "node:assert/strict";
import { it } from "node:test";

import { SIGN_IN_PATH } from "@repo/contract/paths";
import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { z } from "zod";

import { CALLER_IP_HEADER, ownerCookie, signIn } from "../test-support/auth-requests.test-utils.ts";
import { connectSignedOut } from "../test-support/connector-grants.test-utils.ts";
import { OWNER_PASSWORD } from "../test-support/env.ts";
import { readSession } from "./auth.ts";

const TRIES = 10;

const guess = async () => {
  const response = await signIn({ password: "a guess" }, { [CALLER_IP_HEADER]: "203.0.113.9" });

  return response.status;
};

dbSuite("the owner's sign-in", () => {
  it("takes the site's password alone, and is one person however often", async () => {
    const wrong = await signIn({ password: "not the password" });
    assert.strictEqual(wrong.status, 401);
    assert.partialDeepStrictEqual(await wrong.json(), { message: "That isn't the password." });
    assert.deepStrictEqual(wrong.headers.getSetCookie(), []);

    const [first, second] = await Promise.all([ownerCookie(), ownerCookie()]);

    assert.notStrictEqual(await readSession(new Headers({ cookie: first })), null);
    assert.notStrictEqual(await readSession(new Headers({ cookie: second })), null);
    assert.strictEqual(await db.$count(user), 1);
  });

  it("answers no page of another site", async () => {
    const response = await signIn(
      { password: OWNER_PASSWORD },
      { cookie: "any=1", origin: "https://elsewhere.example" },
    );

    assert.strictEqual(response.status, 403);
  });

  it("holds one address to ten tries a minute", async () => {
    for (let attempt = 0; attempt < TRIES; attempt += 1) {
      assert.strictEqual(await guess(), 401);
    }

    assert.strictEqual(await guess(), 429);
  });

  it("goes on to what an assistant asked for", async () => {
    const response = await signIn({
      oauth_query: await connectSignedOut("Claude"),
      password: OWNER_PASSWORD,
    });

    assert.strictEqual(response.status, 200);
    const { url } = z.object({ url: z.string() }).parse(await response.json());
    assert.doesNotMatch(url, new RegExp(SIGN_IN_PATH, "u"));
    assert.match(url, /\/connect\?/u);
  });
});
