import assert from "node:assert/strict";
import { it } from "node:test";

import { headline } from "./headline.ts";

for (const [what, text, expected] of [
  ["the first line with words in it", "\n  \nTurn the  heap\nTwice", "Turn the heap"],
  ["nothing but links", "https://a.example/b", ""],
  ["no links", "Read this https://a.example/b now", "Read this now"],
  ["whole words of a long line", "compost ".repeat(20), `${"compost ".repeat(9)}compost…`],
  ["a long word cut", "a".repeat(100), `${"a".repeat(80)}…`],
] as const) {
  it(`is ${what}`, () => {
    assert.strictEqual(headline(text), expected);
  });
}
