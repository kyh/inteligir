import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Value } from "platejs";
import { createPlateEditor } from "platejs/react";

import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { collectHeadings, railWindow, TOC_RAIL_CAP } from "@repo/editor/toc-outline";

const h = (type: "h1" | "h2" | "h3", text: string) => ({ children: [{ text }], type });
const p = (text: string) => ({ children: [{ text }], type: "p" });

const editorOver = (value: Value) => createPlateEditor({ plugins: EDITOR_KIT, value });

describe("outline targets", () => {
  it("skips an empty heading in the outline", () => {
    const editor = editorOver([h("h1", ""), h("h2", "Real"), p("body")]);

    assert.deepStrictEqual(
      collectHeadings(editor).map(({ id, title }) => `${id} ${title}`),
      ["1 Real"],
    );
  });

  it("follows an edit, a heading inside a block, and a block added above", () => {
    const editor = editorOver([
      h("h1", "Top"),
      { children: [h("h2", "Quoted")], type: "blockquote" },
      h("h2", "Tail"),
    ]);

    const rows = () => collectHeadings(editor).map(({ id, title }) => `${id} ${title}`);
    assert.deepStrictEqual(rows(), ["0 Top", "1.0 Quoted", "2 Tail"]);

    editor.tf.insertText("s", { at: { offset: 4, path: [2, 0] } });
    assert.deepStrictEqual(rows(), ["0 Top", "1.0 Quoted", "2 Tails"]);

    editor.tf.insertNodes(p("lead"), { at: [0] });
    assert.deepStrictEqual(rows(), ["1 Top", "2.0 Quoted", "3 Tails"]);
  });

  it("names a heading by its words, an item link, a date and a formula among them", () => {
    const editor = editorOver([
      {
        children: [
          { text: "Notes on " },
          { children: [{ text: "" }], key: "item-1", type: "mention", value: "Plan" },
          { text: " for " },
          { children: [{ text: "" }], date: "2026-08-22", type: "date" },
          { text: " at " },
          { children: [{ text: "" }], display: "4", source: "=2+2", type: "formulaPill" },
          { text: "" },
        ],
        type: "h2",
      },
    ]);

    assert.deepStrictEqual(
      collectHeadings(editor).map((row) => row.title),
      ["Notes on Plan for 2026-08-22 at 4"],
    );
  });
});

describe("the rail window", () => {
  it("keeps the active row inside the capped rail", () => {
    assert.deepStrictEqual(railWindow(25, 0), { end: TOC_RAIL_CAP, start: 0 });
    assert.deepStrictEqual(railWindow(25, TOC_RAIL_CAP - 1), { end: TOC_RAIL_CAP, start: 0 });
    assert.deepStrictEqual(railWindow(25, TOC_RAIL_CAP), { end: TOC_RAIL_CAP + 1, start: 1 });
    assert.deepStrictEqual(railWindow(25, 24), { end: 25, start: 5 });
  });

  it("is inert for a short outline and clamps a stale index", () => {
    assert.deepStrictEqual(railWindow(5, 3), { end: TOC_RAIL_CAP, start: 0 });
    assert.deepStrictEqual(railWindow(5, 99), { end: TOC_RAIL_CAP, start: 0 });
  });
});
