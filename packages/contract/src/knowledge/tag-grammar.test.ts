import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { inlineTagSpans } from "./tag-grammar.ts";

const tagsIn = (text: string) => inlineTagSpans(text).map(({ tag }) => tag);

describe("an inline tag", () => {
  it("pulls `#tag` tokens from prose", () => {
    assert.deepStrictEqual(tagsIn("A note about #project and #ideas here."), ["project", "ideas"]);
  });

  it("requires a letter first — excludes `#123` and a hex color, letters and all", () => {
    assert.deepStrictEqual(tagsIn("issue #123, #456789 and #0d6efd not tags"), []);
  });

  it("needs a name right after the `#`", () => {
    assert.deepStrictEqual(tagsIn("# heading and a lone # here"), []);
  });

  it("allows nested `a/b` tags and dashes, not a trailing separator", () => {
    assert.deepStrictEqual(tagsIn("#area/deep-dive and #foo/ and #bar-"), [
      "area/deep-dive",
      "foo",
      "bar",
    ]);
  });

  it("does not match `#` glued to a preceding word char (C#, ##h) or a url's fragment", () => {
    assert.deepStrictEqual(
      tagsIn("C# rocks and a ##heading marker, https://example.com/x#frag"),
      [],
    );
  });

  it("spans from its `#` to the name's end, short of a trailing dash", () => {
    assert.deepStrictEqual(inlineTagSpans("see #alpha and #a/b/c plus #bar-."), [
      { end: 10, start: 4, tag: "alpha" },
      { end: 21, start: 15, tag: "a/b/c" },
      { end: 31, start: 27, tag: "bar" },
    ]);
  });

  it("keeps unicode letter tags", () => {
    assert.deepStrictEqual(tagsIn("café notes #café and #日本語"), ["café", "日本語"]);
  });
});
