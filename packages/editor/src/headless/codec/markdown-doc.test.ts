import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lettersKept } from "./markdown-doc.ts";

describe(lettersKept.name, () => {
  it("is the share of the source's letters and digits the written text still holds", () => {
    assert.strictEqual(lettersKept("A page, of 12 words!", "a PAGE of 12 words"), 1);
    assert.strictEqual(lettersKept("a&nbsp;b and a &mdash; b", "a b and a — b"), 7 / 16);
  });

  it("does not pay a dropped letter back with one the writer added", () => {
    assert.strictEqual(lettersKept("abc", "abzzz"), 2 / 3);
  });

  it("holds a source with no letters as kept whole", () => {
    assert.strictEqual(lettersKept(" … ", ""), 1);
  });
});
