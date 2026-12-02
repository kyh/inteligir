import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { findTextOffsets } from "./text-matches.ts";

const LOOSE = { caseSensitive: false, wholeWord: false };

describe("finding literal occurrences", () => {
  it("folds case the unicode way without moving offsets", () => {
    assert.deepStrictEqual(findTextOffsets("ACCIÓN acción", "acción", LOOSE), [
      { length: 6, offset: 0 },
      { length: 6, offset: 7 },
    ]);
  });

  it("honours case-sensitive and whole-word", () => {
    const text = "Deploy deploys deploy_now deploy";
    assert.strictEqual(
      findTextOffsets(text, "deploy", { caseSensitive: true, wholeWord: false }).length,
      3,
    );
    assert.deepStrictEqual(
      findTextOffsets(text, "deploy", { caseSensitive: false, wholeWord: true }),
      [
        { length: 6, offset: 0 },
        { length: 6, offset: 26 },
      ],
    );
  });

  it("treats regex syntax in the needle as text", () => {
    assert.deepStrictEqual(findTextOffsets("a.b axb", "a.b", LOOSE), [{ length: 3, offset: 0 }]);
  });

  it("finds nothing for an empty needle", () => {
    assert.deepStrictEqual(findTextOffsets("anything", "", LOOSE), []);
  });
});

describe("offsets into one string", () => {
  it("keeps the original text's offsets past a letter whose lower case is longer", () => {
    assert.deepStrictEqual(findTextOffsets("İstanbul foo", "FOO", LOOSE), [
      { length: 3, offset: 9 },
    ]);
  });

  it("counts from the start of the string, across a soft break", () => {
    assert.deepStrictEqual(
      findTextOffsets("cat\nCat", "cat", { caseSensitive: true, wholeWord: true }),
      [{ length: 3, offset: 0 }],
    );
    assert.deepStrictEqual(findTextOffsets("cat\nCat", "cat", LOOSE), [
      { length: 3, offset: 0 },
      { length: 3, offset: 4 },
    ]);
  });
});
