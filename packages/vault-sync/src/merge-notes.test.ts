import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { mergeNotes } from "./merge-notes.ts";

const merge = (path: string, before: string, here: string, there: string) =>
  mergeNotes(path, { before, here, there });

describe("two edits of one note", () => {
  it("become one when they touched different lines", () => {
    assert.strictEqual(
      merge("a.md", "one\ntwo\nthree\n", "ONE\ntwo\nthree\n", "one\ntwo\nthree\nfour\n"),
      "ONE\ntwo\nthree\nfour\n",
    );

    assert.strictEqual(merge("a.md", "a\r\nb\r\nc", "A\r\nb\r\nc", "a\r\nb\r\nC"), "A\r\nb\r\nC");
  });

  it("become one when they are the same edit", () => {
    assert.strictEqual(merge("a.md", "one\ntwo", "one\n2", "one\n2"), "one\n2");
  });

  it("stay two when they touched the same line, or the file isn't prose", () => {
    assert.strictEqual(merge("a.md", "one\ntwo", "one\n2", "one\nzwei"), null);
    assert.strictEqual(merge("a.canvas", "{\n}\n", "{ \n}\n", "{\n}\n\n"), null);
  });
});
