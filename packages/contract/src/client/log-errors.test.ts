import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { logErrorsWhen } from "./log-errors.ts";

describe("logErrorsWhen", () => {
  it("passes a call's answer through", async () => {
    assert.equal(await logErrorsWhen(false)({ next: async () => await Promise.resolve(42) }), 42);
  });

  it("rethrows the failure unchanged, so the caller still sees it", async () => {
    const failure = new Error("NOT_FOUND");

    await assert.rejects(
      logErrorsWhen(false)({ next: async () => await Promise.reject(failure) }),
      (thrown) => thrown === failure,
    );
  });
});
