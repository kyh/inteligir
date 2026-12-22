import { createORPCErrorFromJson } from "@orpc/client";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { refusalText } from "./refusal-text.ts";

const FALLBACK = "That couldn't be done. Try again.";

describe("what a failed workspace call says", () => {
  it("says a refusal the contract declares in its own sentence", () => {
    const refused = createORPCErrorFromJson({
      code: "QUOTA",
      data: undefined,
      defined: true,
      message: "Your workspace is full.",
    });

    assert.strictEqual(refusalText(refused, FALLBACK), "Your workspace is full.");
  });

  it("says the screen's fallback for no answer, a fault and anything else, never its words", () => {
    assert.strictEqual(refusalText(new TypeError("Failed to fetch"), FALLBACK), FALLBACK);

    const fault = createORPCErrorFromJson({
      code: "INTERNAL_SERVER_ERROR",
      data: undefined,
      defined: false,
      message: "Internal server error",
    });

    assert.strictEqual(refusalText(fault, FALLBACK), FALLBACK);
    assert.strictEqual(refusalText(undefined, FALLBACK), FALLBACK);
  });
});
