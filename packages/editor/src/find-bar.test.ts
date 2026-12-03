import type { Path, TRange, Value } from "platejs";
import { createPlateEditor } from "platejs/react";
import type { PlateEditor } from "platejs/react";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  cycleFindMatch,
  getFindBarState,
  jumpToFindMatch,
  openFindBar,
  replaceActiveMatch,
  replaceAllMatches,
  setFindQuery,
  setReplaceText,
} from "@repo/editor/find-bar-kit";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";

const VALUE: Value = [
  { children: [{ text: "alpha beta ALPHA gamma" }], type: "p" },
  { children: [{ text: "alpha again" }], type: "p" },
];

const mountEditor = (value: Value = VALUE) => createPlateEditor({ plugins: EDITOR_KIT, value });

const span = (path: Path, from: number, to: number) =>
  ({
    anchor: { offset: from, path },
    focus: { offset: to, path },
  }) satisfies TRange;

const activeMatch = (editor: PlateEditor) => getFindBarState(editor).active?.current ?? null;

const findAndReplace = (editor: PlateEditor, query: string, replacement: string) => {
  openFindBar(editor);
  setFindQuery(editor, query);
  setReplaceText(editor, replacement);
};

describe("replace in the find bar", () => {
  it("replaces the active match, then makes the next one active", () => {
    const editor = mountEditor();
    findAndReplace(editor, "alpha", "omega");
    replaceActiveMatch(editor);
    assert.strictEqual(editor.api.string([0]), "omega beta ALPHA gamma");
    assert.deepStrictEqual(activeMatch(editor), span([0, 0], 11, 16));
  });

  it("replaces every match, last to first, and leaves none behind", () => {
    const editor = mountEditor();
    findAndReplace(editor, "alpha", "o");
    const replaced = replaceAllMatches(editor);
    assert.strictEqual(replaced, 3);
    assert.strictEqual(editor.api.string([0]), "o beta o gamma");
    assert.strictEqual(editor.api.string([1]), "o again");
    assert.strictEqual(activeMatch(editor), null);
  });

  it("rewrites only the match after a letter whose lower case is longer", () => {
    const editor = mountEditor([{ children: [{ text: "İstanbul foo" }], type: "p" }]);
    findAndReplace(editor, "foo", "bar");
    replaceActiveMatch(editor);
    assert.strictEqual(editor.api.string([0]), "İstanbul bar");
  });

  it("follows the active match through an edit before it", () => {
    const editor = mountEditor();
    findAndReplace(editor, "alpha", "omega");
    cycleFindMatch(editor, 1);
    editor.tf.insertText("big ", { at: { offset: 0, path: [0, 0] } });
    assert.deepStrictEqual(activeMatch(editor), span([0, 0], 15, 20));
    replaceActiveMatch(editor);
    assert.strictEqual(editor.api.string([0]), "big alpha beta omega gamma");
  });

  it("lands on the next match, rewriting nothing, when an edit took the active one", () => {
    const editor = mountEditor();
    findAndReplace(editor, "alpha", "omega");
    jumpToFindMatch(editor, "alpha", 1);
    editor.tf.insertText("x", { at: span([0, 0], 15, 16) });
    replaceActiveMatch(editor);
    assert.strictEqual(editor.api.string([0]), "alpha beta ALPHx gamma");
    assert.strictEqual(editor.api.string([1]), "alpha again");
    assert.deepStrictEqual(activeMatch(editor), span([1, 0], 0, 5));
    replaceActiveMatch(editor);
    assert.strictEqual(editor.api.string([0]), "alpha beta ALPHx gamma");
    assert.strictEqual(editor.api.string([1]), "omega again");
  });

  it("never rewrites its own replacement", () => {
    const editor = mountEditor([{ children: [{ text: "a a" }], type: "p" }]);
    findAndReplace(editor, "a", "aa");
    replaceActiveMatch(editor);
    replaceActiveMatch(editor);
    assert.strictEqual(editor.api.string([0]), "aa aa");
  });
});

describe("jumping to a match", () => {
  it("lands on the nth match in document order, opening the bar on that query", () => {
    const editor = mountEditor();
    jumpToFindMatch(editor, "alpha", 2);
    assert.partialDeepStrictEqual(getFindBarState(editor), {
      open: true,
      search: { query: "alpha" },
    });
    assert.deepStrictEqual(activeMatch(editor), span([1, 0], 0, 5));
  });

  it("lands on the last match when the doc has fewer than asked", () => {
    const editor = mountEditor();
    jumpToFindMatch(editor, "gamma", 7);
    assert.deepStrictEqual(activeMatch(editor), span([0, 0], 17, 22));
  });

  it("counts the ordinal among the matches the search's own options find", () => {
    const editor = mountEditor([{ children: [{ text: "cat Cat" }], type: "p" }]);
    jumpToFindMatch(editor, "Cat", 0, { caseSensitive: true, wholeWord: false });
    assert.deepStrictEqual(activeMatch(editor), span([0, 0], 4, 7));
  });
});
