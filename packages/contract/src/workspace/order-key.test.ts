import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { compareText, isOrdKey, ordBetween } from "./order-key.ts";
import { mulberry32 } from "../test-support/seeded-random.test-utils.ts";

describe(isOrdKey.name, () => {
  it("accepts every key the workspace mints, splitting gaps at random (seeded)", () => {
    const rand = mulberry32(0x0e_d0);
    const keys = [ordBetween(null, null)];

    for (let step = 0; step < 2000; step += 1) {
      const at = Math.floor(rand() * (keys.length + 1));
      const key = ordBetween(keys[at - 1] ?? null, keys[at] ?? null);
      keys.splice(at, 0, key);
      assert.strictEqual(isOrdKey(key), true);
    }

    assert.deepStrictEqual(keys.toSorted(), keys);
  });

  for (const key of [
    "",
    "a",
    "a00",
    "b0",
    "A00000000000000000000000000",
    "a0!",
    "a0 ",
    `a${"1".repeat(200)}`,
  ]) {
    it(`refuses ${JSON.stringify(key)}`, () => {
      assert.strictEqual(isOrdKey(key), false);
    });
  }
});

describe(compareText.name, () => {
  it("orders by code point, a character past U+FFFF after every one below it", () => {
    const texts = ["b", "\u{1F600}", "a", "\u{FF5E}", "ab", "\u{E000}", "", "\u{10000}"];
    assert.deepStrictEqual(texts.toSorted(compareText), [
      "",
      "a",
      "ab",
      "b",
      "\u{E000}",
      "\u{FF5E}",
      "\u{10000}",
      "\u{1F600}",
    ]);
    assert.strictEqual(compareText("same", "same"), 0);
  });
});
