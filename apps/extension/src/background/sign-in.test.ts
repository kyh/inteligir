import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it, mock } from "node:test";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { keepConnection, readConnection } from "./connection.ts";
import { cloudSignIn, heldSignIn, saveSignIn, setsSession } from "./sign-in.ts";
import { keptAs } from "./test-support/fake-cloud.test-utils.ts";

const SITE = "https://www.inteligir.com";
const LOCAL = "http://localhost:5174";

const COOKIE = "session-token.c2lnbmF0dXJl%3D";
const EMAIL = "reader@example.test";
const KEPT = keptAs(EMAIL, COOKIE);
const OTHER_COOKIE = "other-token.c2lnbmF0dXJl%3D";
const OTHER_EMAIL = "someone-else@example.test";

const cookieOf = (url: string, name: string, value: string) =>
  ({
    domain: new URL(url).hostname,
    hostOnly: true,
    httpOnly: true,
    name,
    path: "/",
    sameSite: "lax",
    secure: url.startsWith("https:"),
    session: false,
    storeId: "0",
    value,
  }) satisfies Browser.cookies.Cookie;

const jarHolds = (cookies: Readonly<Record<string, string>>) => {
  fakeBrowser.cookies.get = async (details: Browser.cookies.CookieDetails) => {
    const value = cookies[`${new URL(details.url).origin} ${details.name}`];

    return value === undefined ? null : cookieOf(details.url, details.name, value);
  };
};

const cloudAnswers = (answer: () => Promise<Response>) => {
  const asked: Request[] = [];
  network.use(
    http.all("*", async ({ request }) => {
      asked.push(request.clone());

      return await answer();
    }),
  );

  return asked;
};

const sessionOf = (email: string) =>
  Response.json({ session: { id: "session-1" }, user: { email, id: "reader" } });

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  mock.restoreAll();
});

const network = setupServer();

before(() => {
  network.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  network.resetHandlers();
});

after(() => {
  network.close();
});

describe("the browser's sign-in, asked of the cloud", () => {
  it("sends the jar's session cookie as get-session's bearer, with the browser's credentials, and keeps the account it names", async () => {
    jarHolds({ [`${SITE} __Secure-better-auth.session_token`]: COOKIE });
    const asked = cloudAnswers(async () => sessionOf(EMAIL));
    assert.deepStrictEqual(await cloudSignIn(SITE), {
      kind: "signed-in",
      session: { bearer: COOKIE, email: EMAIL, origin: SITE },
    });
    const [request] = asked;
    assert.strictEqual(request?.url, `${SITE}/api/auth/get-session`);
    assert.strictEqual(request?.headers.get("authorization"), `Bearer ${COOKIE}`);
    assert.strictEqual(request?.credentials, "include");
    assert.deepStrictEqual(await readConnection(), KEPT);
  });

  it("reads the cookie Better Auth names on plain http, a local app's", async () => {
    jarHolds({
      [`${LOCAL} __Secure-better-auth.session_token`]: "the wrong one",
      [`${LOCAL} better-auth.session_token`]: COOKIE,
    });
    const asked = cloudAnswers(async () => sessionOf(EMAIL));
    assert.partialDeepStrictEqual(await cloudSignIn(LOCAL), { kind: "signed-in" });
    assert.strictEqual(asked[0]?.headers.get("authorization"), `Bearer ${COOKIE}`);
  });

  it("is signed out, as the account last signed in, once the site signed out or the cloud ended the session", async () => {
    await keepConnection(KEPT);
    jarHolds({});
    const asked = cloudAnswers(async () => sessionOf(EMAIL));
    assert.deepStrictEqual(await cloudSignIn(SITE), { email: EMAIL, kind: "signed-out" });
    assert.deepStrictEqual(asked, []);
    mock.restoreAll();
    jarHolds({ [`${SITE} __Secure-better-auth.session_token`]: COOKIE });
    cloudAnswers(async () => Response.json(null));
    assert.deepStrictEqual(await cloudSignIn(SITE), { email: EMAIL, kind: "signed-out" });
    assert.deepStrictEqual(await readConnection(), KEPT);
  });

  it("names no account where none was ever signed in", async () => {
    jarHolds({});
    assert.deepStrictEqual(await cloudSignIn(LOCAL), { kind: "none" });
  });

  it("says nothing of the session when the cloud did not answer, or answered a fault of its own", async () => {
    jarHolds({ [`${SITE} __Secure-better-auth.session_token`]: COOKIE });
    cloudAnswers(async () => await Promise.resolve(HttpResponse.error()));
    assert.strictEqual(await cloudSignIn(SITE), null);
    network.resetHandlers();
    cloudAnswers(async () => new Response("down", { status: 503 }));
    assert.strictEqual(await cloudSignIn(SITE), null);
    assert.strictEqual(await readConnection(), null);
  });
});

const told = (name: string, cause: "explicit" | "overwrite") =>
  setsSession({ cause, cookie: cookieOf(SITE, name, COOKIE), removed: cause === "overwrite" });

describe("a change the jar tells of", () => {
  it("is a sign-in only as a session cookie set, under either name Better Auth gives it", () => {
    assert.strictEqual(told("__Secure-better-auth.session_token", "explicit"), true);
    assert.strictEqual(told("better-auth.session_token", "explicit"), true);
    assert.strictEqual(told("better-auth.session_token", "overwrite"), false);
    assert.strictEqual(told("better-auth.dont_remember", "explicit"), false);
  });
});

describe("the sign-in a save goes under", () => {
  it("is the account's, asked of nobody, while the jar holds the cookie the cloud read it under", async () => {
    await keepConnection(KEPT);
    jarHolds({ [`${SITE} __Secure-better-auth.session_token`]: COOKIE });
    const asked = cloudAnswers(async () => sessionOf(OTHER_EMAIL));
    assert.deepStrictEqual(await saveSignIn(SITE), {
      kind: "signed-in",
      session: { bearer: COOKIE, email: EMAIL, origin: SITE },
    });
    assert.deepStrictEqual(asked, []);
  });

  it("is the account the cloud names once the jar holds another cookie, never the last account under it", async () => {
    await keepConnection(KEPT);
    jarHolds({ [`${SITE} __Secure-better-auth.session_token`]: OTHER_COOKIE });
    assert.deepStrictEqual(await heldSignIn(SITE), { kind: "none" });
    const asked = cloudAnswers(async () => sessionOf(OTHER_EMAIL));
    assert.deepStrictEqual(await saveSignIn(SITE), {
      kind: "signed-in",
      session: { bearer: OTHER_COOKIE, email: OTHER_EMAIL, origin: SITE },
    });
    assert.strictEqual(asked.length, 1);
    assert.deepStrictEqual(await readConnection(), keptAs(OTHER_EMAIL, OTHER_COOKIE));
  });

  it("is nobody's while the cloud has yet to say whose the jar's other cookie is, so no save goes or waits under the last account", async () => {
    await keepConnection(KEPT);
    jarHolds({ [`${SITE} __Secure-better-auth.session_token`]: OTHER_COOKIE });
    cloudAnswers(async () => await Promise.resolve(HttpResponse.error()));
    assert.deepStrictEqual(await saveSignIn(SITE), { kind: "none" });
    assert.deepStrictEqual(await readConnection(), KEPT);
  });

  it("is signed out when the jar holds no cookie, as the site's sign-out leaves it", async () => {
    await keepConnection(KEPT);
    jarHolds({});
    assert.deepStrictEqual(await heldSignIn(LOCAL), { email: EMAIL, kind: "signed-out" });
  });

  it("asks the cloud once in a browser never read signed in, so a sign-in on the site saves at the first click", async () => {
    jarHolds({ [`${LOCAL} better-auth.session_token`]: COOKIE });
    const asked = cloudAnswers(async () => sessionOf(EMAIL));
    assert.deepStrictEqual(await saveSignIn(LOCAL), {
      kind: "signed-in",
      session: { bearer: COOKIE, email: EMAIL, origin: LOCAL },
    });
    assert.strictEqual(asked.length, 1);
  });
});
