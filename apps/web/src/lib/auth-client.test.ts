import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import assert from "node:assert/strict";
import { after, afterEach, beforeEach, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";
import { setSuiteEnv } from "../test-support/env.ts";

const cloud = { getSession: async () => Response.json(null) };
const network = setupServer(http.all("*", async () => await cloud.getSession()));

network.listen({ onUnhandledRequest: "error" });

setSuiteEnv("BETTER_AUTH_URL", "http://localhost");

const { activeSession, answerOf, authClient, authErrorMessage, keepSession, SESSION_READ_MS } =
  await import("./auth-client.ts");

after(() => {
  network.close();
});

const answering = (status: number) => async () => Response.json(null, { status });

const offline = async () => await Promise.resolve(HttpResponse.error());

beforeEach(() => {
  mock.timers.enable();
});

afterEach(() => {
  mock.timers.reset();
});

describe("reading who is signed in", () => {
  for (const [_case, getSession, kind] of [
    ["no session", answering(200), "signed-out"],
    ["a session lost as it was read", answering(401), "signed-out"],
    ["a fault of the site's", answering(500), "unknown"],
    ["no network", offline, "unknown"],
  ] as const) {
    it(`reads ${_case} as its own answer, and never rejects`, async () => {
      cloud.getSession = getSession;
      assert.deepStrictEqual(await activeSession(), { kind });
    });
  }
});

const signIn = async () =>
  await answerOf(authClient.signIn.emailOtp({ email: "a@b.test", otp: "000000" }));

describe("a form reading a refusal", () => {
  it("reads what the server said, not the status text the call threw", async () => {
    cloud.getSession = async () =>
      Response.json(
        { message: "Codes are off for now." },
        { status: 403, statusText: "FORBIDDEN" },
      );

    const { error } = await signIn();
    assert.strictEqual(error?.status, 403);
    assert.strictEqual(authErrorMessage(error), "Codes are off for now.");
  });

  it("throws on when no server answered, so the form can say so", async () => {
    cloud.getSession = offline;
    await assert.rejects(signIn());
  });
});

describe("keeping a tab's session", () => {
  it("reads it inside the day a session waits to slide, and keeps reading", async () => {
    let reads = 0;

    keepSession(async () => {
      reads += 1;
      await Promise.resolve();
    });
    assert.strictEqual(reads, 0);
    assert.ok(SESSION_READ_MS < 86_400_000);

    await advanceTimers(2 * SESSION_READ_MS);
    assert.strictEqual(reads, 2);
  });
});
