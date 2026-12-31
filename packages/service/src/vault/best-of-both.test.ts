import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bestOfBoth } from "./best-of-both.ts";

const meant = (...paths: readonly string[]) => paths.map((path) => ({ lines: ["meaning"], path }));

const worded = (isTogether: boolean, ...paths: readonly string[]) =>
  paths.map((path) => ({ isTogether, lines: ["words"], path }));

describe("two rankings as one", () => {
  it("puts a file both found first, with the lines that hold the words, and drops none", () => {
    assert.deepStrictEqual(bestOfBoth(worded(true, "a", "both"), meant("b", "both", "c"), 10), [
      { lines: ["words"], path: "both" },
      { lines: ["words"], path: "a" },
      { lines: ["meaning"], path: "b" },
      { lines: ["meaning"], path: "c" },
    ]);
  });

  it("puts a file that holds the words far apart after what was meant", () => {
    const hits = bestOfBoth([...worded(false, "long"), ...worded(true, "a")], meant("b", "c"), 10);

    assert.deepStrictEqual(
      hits.map(({ path }) => path),
      ["a", "b", "c", "long"],
    );
  });

  it("answers no more than it was asked for", () => {
    assert.strictEqual(bestOfBoth(worded(true, "a", "b"), meant("c"), 2).length, 2);
  });
});
