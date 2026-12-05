import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeApi, TextApi } from "platejs";
import type { Path } from "platejs";
import { createPlateEditor } from "platejs/react";
import type { PlateEditor } from "platejs/react";

import { parseMarkdown, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { leaveHidden } from "@repo/editor/nodes/hidden-caret";

const NOTE = [
  "before",
  "",
  "::::tabs",
  ":::tab[One]",
  "first tab",
  ":::",
  "",
  ":::tab[Two]",
  "second tab",
  "",
  "its second line",
  ":::",
  "::::",
  "",
  "```mermaid",
  "graph TD",
  "```",
  "",
].join("\n");

const GROUP = [1] satisfies Path;
const DIAGRAM = [2] satisfies Path;

const noteEditor = () => {
  const parsed = parseMarkdown(NOTE);
  assert.ok(parsed.ok);

  return createPlateEditor({ plugins: EDITOR_KIT, value: parsed.value });
};

const pathOf = (editor: PlateEditor, text: string) => {
  for (const [node, path] of NodeApi.texts(editor)) {
    if (TextApi.isText(node) && node.text === text) {
      return path;
    }
  }

  throw new Error(`no text node reads "${text}"`);
};

const caretIn = (editor: PlateEditor, text: string, offset = 2) => {
  editor.tf.select({ offset, path: pathOf(editor, text) });
};

describe("a caret in what a node hides", () => {
  it("moves to the start of the tab now shown, so what is typed is seen", () => {
    const editor = noteEditor();
    caretIn(editor, "first tab");

    leaveHidden(editor, GROUP, [...GROUP, 1]);
    editor.tf.insertText("typed ");

    assert.ok(serializeNote(editor).includes("typed second tab"));
    assert.ok(serializeNote(editor).includes("\nfirst tab\n"));
  });

  it("stays in the tab shown and outside the group", () => {
    const editor = noteEditor();

    for (const text of ["its second line", "before"]) {
      caretIn(editor, text);
      const held = structuredClone(editor.selection);

      leaveHidden(editor, GROUP, [...GROUP, 1]);

      assert.deepStrictEqual(editor.selection, held);
    }
  });

  it("collapses a range with one end hidden into what is shown", () => {
    const editor = noteEditor();
    editor.tf.select({
      anchor: { offset: 0, path: pathOf(editor, "before") },
      focus: { offset: 3, path: pathOf(editor, "second tab") },
    });

    leaveHidden(editor, GROUP, [...GROUP, 0]);

    const start = { offset: 0, path: pathOf(editor, "first tab") };
    assert.deepStrictEqual(editor.selection, { anchor: start, focus: start });
  });

  it("leaves a block that shows none of its text, and a caret beside it stays", () => {
    const editor = noteEditor();
    caretIn(editor, "graph TD");

    leaveHidden(editor, DIAGRAM);
    assert.strictEqual(editor.selection, null);

    caretIn(editor, "before");
    leaveHidden(editor, DIAGRAM);
    assert.notStrictEqual(editor.selection, null);
  });

  it("does nothing with no caret", () => {
    const editor = noteEditor();

    leaveHidden(editor, GROUP, [...GROUP, 1]);

    assert.strictEqual(editor.selection, null);
  });
});
