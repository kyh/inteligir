import { CONNECTOR_CONSENT_PATH } from "@repo/contract/connector";
import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it, mock } from "node:test";
import { z } from "zod";

import {
  askSignUpCode,
  authFetch,
  authPost,
  CALLER_IP_HEADER,
  cookieHeaderOf,
  mintCode,
  mintSignInCode,
  ORIGIN,
  readCode,
  sessionOf,
  signInWithCode,
  signUp,
  signUpUser,
} from "../test-support/auth-requests.test-utils.ts";
import { connectSignedOut } from "../test-support/connector-grants.test-utils.ts";

const UNLISTED_AUTH_ROUTES = [
  ["GET", "/list-sessions"],
  ["POST", "/delete-user"],
  ["GET", "/callback/x"],
  ["POST", "/get-session"],
  ["POST", "/sign-in/email"],
  ["POST", "/sign-up/email"],
  ["POST", "/request-password-reset"],
] as const;

const INVITE_REFUSED = "That invite code doesn't work.";
const ACCOUNT_EXISTS = "An account already uses that email. Sign in instead.";
const CODE_REFUSED = "That code didn't work. Check it, or send a new one.";

const signInBodySchema = z.looseObject({ token: z.string() });

const handedOnSchema = z.object({ redirect: z.literal(true), url: z.string() });

const signInAs = async (email: string) => await signInWithCode(email, { origin: ORIGIN });

const accountsAt = async (email: string) =>
  await db.select({ id: user.id }).from(user).where(eq(user.email, email));

const invited = async (email: string, inviteCode: string, name = "Invited") => ({
  code: await mintSignInCode(email),
  email,
  inviteCode,
  name,
});

dbSuite("invite-gated sign-up", () => {
  it("creates the account from its mailed code and burns the invite", async () => {
    await mintCode("INVITE-OK");

    const response = await signUp(await invited("ada@example.test", "INVITE-OK", "Ada"));

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.headers.get("set-auth-token"), null);
    assert.strictEqual(response.headers.get("access-control-expose-headers"), null);
    assert.strictEqual(
      response.headers.getSetCookie().some((c) => c.includes("session_token=")),
      true,
    );
    const signedIn = await sessionOf({ cookie: cookieHeaderOf(response) });
    assert.partialDeepStrictEqual(signedIn?.user, { email: "ada@example.test", name: "Ada" });

    const row = await readCode("INVITE-OK");
    assert.strictEqual(row?.redeemedBy, "ada@example.test");
    assert.notStrictEqual(row?.redeemedAt, null);
  });

  it("refuses an unknown invite without creating anything", async () => {
    const response = await signUp(await invited("mallory@example.test", "NO-SUCH-CODE"));

    assert.strictEqual(response.status, 403);
    assert.deepStrictEqual(await response.json(), { message: INVITE_REFUSED });
    assert.deepStrictEqual(await accountsAt("mallory@example.test"), []);
  });

  it("refuses an invite that has already been redeemed", async () => {
    await mintCode("INVITE-ONCE");
    const first = await signUp(await invited("first@example.test", "INVITE-ONCE"));
    assert.strictEqual(first.status, 200);

    const second = await signUp(await invited("second@example.test", "INVITE-ONCE"));
    assert.strictEqual(second.status, 403);
    assert.deepStrictEqual(await second.json(), { message: INVITE_REFUSED });
    const claimed = await readCode("INVITE-ONCE");
    assert.strictEqual(claimed?.redeemedBy, "first@example.test");
  });

  it("refuses an address an account holds, before the invite is claimed", async () => {
    await signUpUser("taken@example.test");
    await mintCode("INVITE-AGAIN");

    const response = await signUp(await invited("Taken@Example.test", "INVITE-AGAIN"));
    assert.strictEqual(response.status, 409);
    assert.deepStrictEqual(await response.json(), { message: ACCOUNT_EXISTS });

    const row = await readCode("INVITE-AGAIN");
    assert.strictEqual(row?.redeemedAt, null);
  });

  it("releases the claim when the code is wrong", async () => {
    await mintCode("INVITE-WRONG");
    const asked = await invited("wrong@example.test", "INVITE-WRONG");
    const code = asked.code === "000000" ? "111111" : "000000";

    const response = await signUp({ ...asked, code });
    assert.strictEqual(response.status, 400);
    assert.deepStrictEqual(await response.json(), { message: CODE_REFUSED });

    const row = await readCode("INVITE-WRONG");
    assert.strictEqual(row?.redeemedAt, null);
    assert.strictEqual(row?.redeemedBy, null);
    assert.deepStrictEqual(await accountsAt("wrong@example.test"), []);
  });

  it("hands a sign-up begun by an assistant's connect on to its consent", async () => {
    await mintCode("INVITE-CONNECT");
    const oauthQuery = await connectSignedOut("Joining");

    const response = await signUp({
      ...(await invited("joining@example.test", "INVITE-CONNECT")),
      oauthQuery,
    });

    assert.strictEqual(response.status, 200);
    const handedOn = handedOnSchema.parse(await response.json());
    assert.strictEqual(new URL(handedOn.url, ORIGIN).pathname, CONNECTOR_CONSENT_PATH);
    const signedIn = await sessionOf({ cookie: cookieHeaderOf(response) });
    assert.strictEqual(signedIn?.user.email, "joining@example.test");
  });

  it("makes the account and lands it home when the connect's link no longer verifies", async () => {
    await mintCode("INVITE-STALE");
    const signed = new URLSearchParams(await connectSignedOut("Stale"));
    signed.set("scope", "workspace");

    const response = await signUp({
      ...(await invited("stale@example.test", "INVITE-STALE")),
      oauthQuery: signed.toString(),
    });

    assert.strictEqual(response.status, 200);
    assert.strictEqual(handedOnSchema.safeParse(await response.json()).success, false);
    const row = await readCode("INVITE-STALE");
    assert.strictEqual(row?.redeemedBy, "stale@example.test");
  });

  it("refuses a malformed body or code before touching the invite", async () => {
    await mintCode("INVITE-UNTOUCHED");

    const malformed = await signUp({ inviteCode: "INVITE-UNTOUCHED" });
    assert.strictEqual(malformed.status, 400);

    const shortCode = await signUp({
      code: "123",
      email: "short@example.test",
      inviteCode: "INVITE-UNTOUCHED",
      name: "Short",
    });

    assert.strictEqual(shortCode.status, 400);
    assert.deepStrictEqual(await shortCode.json(), { message: CODE_REFUSED });
    const untouched = await readCode("INVITE-UNTOUCHED");
    assert.strictEqual(untouched?.redeemedAt, null);
  });

  it("mails a code for an open invite and a new address, and spends neither", async () => {
    await mintCode("INVITE-ASK");
    const logged = mock.method(console, "log");

    const asked = await askSignUpCode({ email: "asker@example.test", inviteCode: "INVITE-ASK" });
    assert.strictEqual(asked.status, 200);
    assert.match(
      logged.mock.calls.flatMap((call) => call.arguments).join("\n"),
      /\d{6} is your inteligir sign-in code/u,
    );
    logged.mock.restore();

    const row = await readCode("INVITE-ASK");
    assert.strictEqual(row?.redeemedAt, null);
    assert.deepStrictEqual(await accountsAt("asker@example.test"), []);
  });

  it("mails no code for an unknown invite or an address an account holds", async () => {
    await signUpUser("holder@example.test");
    await mintCode("INVITE-HOLDER");

    const unknown = await askSignUpCode({ email: "x@example.test", inviteCode: "NOPE-NOPE" });
    assert.strictEqual(unknown.status, 403);

    const held = await askSignUpCode({ email: "holder@example.test", inviteCode: "INVITE-HOLDER" });
    assert.strictEqual(held.status, 409);
    assert.deepStrictEqual(await held.json(), { message: ACCOUNT_EXISTS });
  });

  it("never makes an account from the public sign-in, with a code or without", async () => {
    const logged = mock.method(console, "log");

    const sent = await authPost(
      "/email-otp/send-verification-otp",
      { origin: ORIGIN },
      { email: "stranger@example.test", type: "sign-in" },
    );

    assert.strictEqual(sent.status, 200);
    assert.ok(
      !logged.mock.calls
        .flatMap((call) => call.arguments)
        .join("\n")
        .includes("stranger@example.test"),
    );
    logged.mock.restore();

    const signIn = await signInAs("stranger@example.test");
    assert.strictEqual(signIn.status, 400);
    assert.deepStrictEqual(await accountsAt("stranger@example.test"), []);
  });

  it("answers 404 on a Better Auth route no client calls, even to a signed-in browser", async () => {
    const { cookie } = await signUpUser("surface@example.test");
    const headers = { cookie, origin: ORIGIN };

    for (const [method, path] of UNLISTED_AUTH_ROUTES) {
      const response = await authFetch(path, {
        body: method === "POST" ? "{}" : undefined,
        headers: { ...headers, "content-type": "application/json" },
        method,
      });

      assert.strictEqual(response.status, 404, `${method} ${path}`);
      assert.strictEqual(await response.text(), "not found", `${method} ${path}`);
    }
  });

  it("signs an invited account back in by a code, into a cookie and nothing else", async () => {
    await signUpUser("grace@example.test");

    const signIn = await signInAs("grace@example.test");
    assert.strictEqual(signIn.status, 200);
    assert.strictEqual(signIn.headers.get("set-auth-token"), null);
    const { token } = signInBodySchema.parse(await signIn.json());

    assert.strictEqual(await sessionOf({ authorization: `Bearer ${token}` }), null);
    const asCookie = await sessionOf({ cookie: cookieHeaderOf(signIn) });
    assert.strictEqual(asCookie?.user.email, "grace@example.test");
  });
});

const windowAttempt = (inviteCode: string) => ({
  code: "123456",
  email: "window@example.test",
  inviteCode,
  name: "Window",
});

dbSuite("the invite gate's window", () => {
  it("closes on the eleventh attempt from one address, before it reads the code", async () => {
    const caller = { [CALLER_IP_HEADER]: "203.0.113.77" };

    for (let tried = 0; tried < 10; tried += 1) {
      const refused = await signUp(windowAttempt("NOT-A-CODE"), caller);
      assert.strictEqual(refused.status, 403);
    }

    await mintCode("INVITE-WINDOW");
    const closed = await signUp(windowAttempt("INVITE-WINDOW"), caller);
    assert.strictEqual(closed.status, 429);
    const untouched = await readCode("INVITE-WINDOW");
    assert.strictEqual(untouched?.redeemedAt, null);
  });
});
