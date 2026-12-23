import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { numberText } from "./number-text.ts";

describe(numberText.name, () => {
  it("writes a number the way its property does, keeping its decimals", () => {
    assert.strictEqual(numberText({ format: "percent" }, 12.5), "12.5%");
    assert.strictEqual(numberText({ format: "percent" }, 40), "40%");
    assert.strictEqual(numberText({ format: "dollar" }, 1234.5), "$1,234.50");
    assert.strictEqual(numberText({ format: "number" }, 1234.5), "1,234.5");
  });
});
