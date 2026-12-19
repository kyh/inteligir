import { rateLimit } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { afterEach, it, mock } from "node:test";

import { getAuth } from "../auth/auth.ts";
import { holderRateKey, RATE_WINDOWS } from "../rate-limit.ts";
import { signInPhone, signUpUser, userIdOf } from "../test-support/auth-requests.test-utils.ts";
import { buildHeaders, phoneHeaders, v1Link, v1Post } from "../test-support/v1-link.test-utils.ts";

afterEach(() => {
  mock.restoreAll();
});

dbSuite("the wire past admission", () => {
  it("answers 404 for a path no row serves, and 413 for a call past the cap", async () => {
    await signUpUser("wire-paths@example.test");
    const phone = phoneHeaders(await signInPhone("wire-paths@example.test"));
    const missing = await v1Post("account/no-such-row", phone);
    assert.strictEqual(missing.status, 404);

    const huge = await v1Post(
      "account/delete",
      phone,
      JSON.stringify({ json: { password: "x".repeat(4_600_000) } }),
    );

    assert.strictEqual(huge.status, 413);
  });

  it("hands no other origin an answer", async () => {
    await signUpUser("wire-cors@example.test");
    const phone = phoneHeaders(await signInPhone("wire-cors@example.test"));

    for (const origin of ["https://elsewhere.example", "null"]) {
      const answer = await v1Post("account/devices/list", { ...phone, origin });
      assert.strictEqual(answer.status, 200);
      assert.strictEqual(answer.headers.get("access-control-allow-origin"), null, origin);
    }
  });

  it("answers a row's refusal that names its wait with that wait as `retry-after`", async () => {
    await signUpUser("wire-wait@example.test");
    const cookie = await signInPhone("wire-wait@example.test");
    await db.insert(rateLimit).values({
      count: RATE_WINDOWS.fileReserve.max,
      id: crypto.randomUUID(),
      key: holderRateKey("fileReserve", await userIdOf(cookie)),
      lastRequest: Date.now(),
    });
    const reserve = { bytes: 3, mime: "text/plain", sha: "a".repeat(64) };

    const refused = await v1Post(
      "workspace/blobs/reserve",
      phoneHeaders(cookie),
      JSON.stringify({ json: reserve }),
    );

    assert.strictEqual(refused.status, 429);
    const retryAfter = Number(refused.headers.get("retry-after"));
    assert.ok(retryAfter >= 59);
    assert.ok(retryAfter <= 61);
    assert.partialDeepStrictEqual(await refused.json(), {
      json: { code: "TOO_MANY_REQUESTS", data: { retryAfterSeconds: retryAfter }, defined: true },
    });
  });

  it("answers a throw as the protocol's fault, never Next's own 500, and logs it", async () => {
    const logged = mock.method(console, "error", () => {});
    mock.method(
      getAuth().api,
      "getSession",
      async () => {
        await Promise.reject(new Error("Postgres is down"));
      },
      { times: 1 },
    );
    const phone = v1Link({ ...buildHeaders(), cookie: "any", "expo-origin": "inteligir://" });
    assert.deepStrictEqual(await phone.refusalOf(phone.account.devices.list()), {
      code: "INTERNAL_SERVER_ERROR",
      defined: false,
      status: 500,
    });
    logged.mock.restore();
    assert.partialDeepStrictEqual(
      logged.mock.calls.map((call) => call.arguments),
      [[{ event: "unhandled-error", message: "Postgres is down" }]],
    );
  });
});
