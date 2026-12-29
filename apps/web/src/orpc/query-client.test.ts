import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { createQueryClient } from "./query-client.ts";

describe("createQueryClient", () => {
  test("never retries a query on the server, where a retry holds the render", async () => {
    let calls = 0;

    const failing = createQueryClient().query({
      queryFn: () => {
        calls += 1;

        throw new TypeError("fetch failed");
      },
      queryKey: ["failing"],
    });

    await assert.rejects(failing, TypeError);
    assert.equal(calls, 1);
  });
});
