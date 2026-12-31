import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bestOfBoth } from "./best-of-both.ts";

const hits = (by: string, ...paths: readonly string[]) =>
  paths.map((path) => ({ lines: [by], path }));

describe("two rankings as one", () => {
  it("puts a file both found first, with the first list's lines, and drops none", () => {
    assert.deepStrictEqual(
      bestOfBoth(hits("words", "a", "both"), hits("meaning", "b", "both", "c"), 10),
      [
        { lines: ["words"], path: "both" },
        { lines: ["words"], path: "a" },
        { lines: ["meaning"], path: "b" },
        { lines: ["meaning"], path: "c" },
      ],
    );
  });

  it("answers no more than it was asked for", () => {
    assert.strictEqual(bestOfBoth(hits("words", "a", "b"), hits("meaning", "c"), 2).length, 2);
  });
});
