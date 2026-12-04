import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ElementApi, NodeApi, TextApi } from "platejs";
import type { Path } from "platejs";
import { createPlateEditor } from "platejs/react";
import type { PlateEditor } from "platejs/react";

import { insertTableRow } from "@platejs/table";

import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { TOUCH_EDITOR_KIT } from "@repo/editor/kits/touch-editor-kit";
import { lockHolds } from "@repo/editor/nodes/rich-block-lock";
import { parseMarkdown, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { installFakeEditorHost } from "@repo/editor/test-support/fake-editor-host.test-utils";

const NOTE = [
  "before",
  "",
  "```inteligir-chart",
  '{"type":"bar","data":[{"label":"A","value":3}]}',
  "```",
  "",
  "```inteligir-canvas",
  "[inteligir:grid:v2]",
  "..##..",
  "```",
  "",
  "```inteligir-html",
  "<p>hello</p>",
  "```",
  "",
  "::::tabs",
  ":::tab[One]",
  "inside the first tab",
  ":::",
  "",
  ":::tab[Two]",
  "inside the second tab",
  ":::",
  "::::",
  "",
  "::::columns",
  ":::column",
  "left column",
  ":::",
  "",
  ":::column",
  "right column",
  ":::",
  "::::",
  "",
  "after",
  "",
].join("\n");

const valueOf = (md: string) => {
  const parsed = parseMarkdown(md);

  if (!parsed.ok) {
    throw new Error(`the note must parse: ${parsed.reason.kind}`);
  }

  return parsed.value;
};

const touchEditor = (md = NOTE) =>
  createPlateEditor({ plugins: TOUCH_EDITOR_KIT, value: valueOf(md) });

const topLevelPath = (editor: PlateEditor, type: string) => {
  const index = editor.children.findIndex(
    (node) => ElementApi.isElement(node) && node.type === type,
  );

  if (index === -1) {
    throw new Error(`the note holds no ${type}`);
  }

  return [index] satisfies Path;
};

const textPath = (editor: PlateEditor, text: string) => {
  for (const [node, path] of NodeApi.texts(editor)) {
    if (TextApi.isText(node) && node.text === text) {
      return path;
    }
  }

  throw new Error(`no text node reads "${text}"`);
};

const TABLE = ["| a | b |", "| - | - |", "| 1 | 2 |"];

const TABLES_NOTE = [
  ...TABLE,
  "",
  "::::columns",
  ":::column",
  ...TABLE,
  ":::",
  "",
  ":::column",
  "right column",
  ":::",
  "::::",
  "",
].join("\n");

const elementAt = (editor: PlateEditor, path: Path) => {
  const node = NodeApi.get(editor, path);

  if (!ElementApi.isElement(node)) {
    throw new TypeError(`no element at ${path.join(".")}`);
  }

  return node;
};

const snapshot = (editor: PlateEditor) => ({
  bytes: serializeNote(editor),
  children: structuredClone(editor.children),
  undos: editor.history.undos.length,
});

const RICH_VOIDS = ["chart_block", "canvas_block", "html_block"] as const;

describe("the rich-block lock refuses every edit inside a locked block", () => {
  beforeEach(() => {
    installFakeEditorHost();
  });

  for (const type of RICH_VOIDS) {
    it(`a ${type} keeps its payload and its text`, () => {
      const editor = touchEditor();
      const before = snapshot(editor);
      const at = topLevelPath(editor, type);

      editor.tf.setNodes({ value: "{}" }, { at });
      editor.tf.insertText("typed", { at: { offset: 0, path: [...at, 0] }, voids: true });

      assert.deepStrictEqual(snapshot(editor), before);
    });
  }

  for (const [_where, text] of [
    ["the first tab", "inside the first tab"],
    ["a column", "left column"],
  ] as const) {
    it(`typing, deleting and splitting inside ${_where} change nothing`, () => {
      const editor = touchEditor();
      const before = snapshot(editor);
      const at = textPath(editor, text);

      editor.tf.insertText("typed", { at: { offset: 0, path: at } });
      editor.tf.select({ offset: text.length, path: at });
      editor.tf.deleteBackward("character");
      editor.tf.insertBreak();
      editor.tf.setNodes({ type: "h1" }, { at: at.slice(0, -1) });

      assert.deepStrictEqual(snapshot(editor), before);
    });
  }

  it("a tab keeps its label and a column its width", () => {
    const editor = touchEditor();
    const before = snapshot(editor);

    editor.tf.setNodes({ label: "Renamed" }, { at: [...topLevelPath(editor, "tab_group"), 0] });
    editor.tf.setNodes({ width: "70%" }, { at: [...topLevelPath(editor, "column_group"), 0] });
    editor.tf.insertNodes(
      { children: [{ children: [{ text: "" }], type: "p" }], label: "Three", type: "tab_panel" },
      { at: [...topLevelPath(editor, "tab_group"), 2] },
    );

    assert.deepStrictEqual(snapshot(editor), before);
  });

  for (const [_group, md] of [
    ["tab group", "before\n\n::::tabs\n:::tab[One]\ninside\n:::\n::::\n\nafter\n"],
    [
      "column group",
      "before\n\n::::columns\n:::column\nleft\n:::\n\n:::column\nright\n:::\n::::\n\nafter\n",
    ],
  ] as const) {
    it(`a backspace from the paragraph after a ${_group} leaves the group whole`, () => {
      const editor = touchEditor(md);
      const before = snapshot(editor);
      editor.tf.select({ offset: 0, path: textPath(editor, "after") });

      editor.tf.deleteBackward("character");

      assert.deepStrictEqual(snapshot(editor), before);
    });
  }

  it("typing beside a locked block changes only that paragraph", () => {
    const editor = touchEditor();
    const before = serializeNote(editor);

    editor.tf.insertText("!", {
      at: { offset: "before".length, path: textPath(editor, "before") },
    });
    editor.tf.insertText("?", { at: { offset: "after".length, path: textPath(editor, "after") } });

    assert.strictEqual(
      serializeNote(editor),
      before.replace("before\n", "before!\n").replace("\nafter\n", "\nafter?\n"),
    );
  });

  for (const type of [...RICH_VOIDS, "tab_group", "column_group"]) {
    it(`a whole ${type} can still be deleted, and one undo brings it back`, () => {
      const editor = touchEditor();
      const before = serializeNote(editor);

      editor.tf.removeNodes({ at: topLevelPath(editor, type) });
      assert.notStrictEqual(serializeNote(editor), before);

      editor.tf.undo();
      assert.strictEqual(serializeNote(editor), before);
    });
  }

  it("a whole block inserted with what a normalizer fixes lands fixed", () => {
    const editor = touchEditor("before\n");

    editor.tf.insertNodes(
      {
        children: [
          { children: [{ children: [], type: "p" }], type: "column", width: "50%" },
          {
            children: [{ children: [{ text: "right" }], type: "p" }],
            type: "column",
            width: "50%",
          },
        ],
        type: "column_group",
      },
      { at: [1] },
    );

    assert.partialDeepStrictEqual(NodeApi.get(editor, [1, 0, 0]), { children: [{ text: "" }] });
  });

  it("a pill a column holds shows what a pill outside it now gives", () => {
    const editor = touchEditor(
      [
        'rate :formula[2]{name="rate" source="2"}',
        "",
        "::::columns",
        ":::column",
        'cost :formula[20]{name="cost" source="rate*10"}',
        ":::",
        "",
        ":::column",
        "right column",
        ":::",
        "::::",
        "",
      ].join("\n"),
    );

    editor.tf.setNodes({ source: "rate*100" }, { at: [1, 0, 0, 1] });
    assert.ok(serializeNote(editor).includes(':formula[20]{name="cost" source="rate*10"}'));

    editor.tf.setNodes({ source: "3" }, { at: [0, 1] });
    assert.ok(serializeNote(editor).includes(':formula[30]{name="cost" source="rate*10"}'));
  });

  it("a re-seed replaces the whole note, locked blocks and all", () => {
    const editor = touchEditor();
    const next = NOTE.replace('"value":3', '"value":9').replace("left column", "moved left");

    editor.tf.setValue(valueOf(next));

    assert.strictEqual(serializeNote(editor), serializeNote(touchEditor(next)));
    assert.ok(serializeNote(editor).includes("moved left"));
  });

  it("a table a column holds is held and takes no row, and one beside the columns takes it", () => {
    const editor = touchEditor(TABLES_NOTE);
    const group = topLevelPath(editor, "column_group");
    const inside = [...group, 0, 0] satisfies Path;

    assert.strictEqual(elementAt(editor, inside).type, "table");
    assert.strictEqual(lockHolds(editor, elementAt(editor, inside)), true);
    assert.strictEqual(lockHolds(editor, elementAt(editor, group)), true);
    assert.strictEqual(lockHolds(editor, elementAt(editor, [0])), false);

    const before = snapshot(editor);
    insertTableRow(editor, { at: inside });
    assert.deepStrictEqual(snapshot(editor), before);

    insertTableRow(editor, { at: [0] });
    assert.strictEqual(elementAt(editor, [0]).children.length, 3);
  });

  it("an editor with no lock holds nothing", () => {
    const editor = createPlateEditor({ plugins: EDITOR_KIT, value: valueOf(TABLES_NOTE) });
    const group = topLevelPath(editor, "column_group");

    assert.strictEqual(lockHolds(editor, elementAt(editor, group)), false);
    assert.strictEqual(lockHolds(editor, elementAt(editor, [...group, 0, 0])), false);
  });
});
