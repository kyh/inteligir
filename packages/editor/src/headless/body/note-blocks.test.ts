import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSlateEditor } from "platejs";
import type { TElement } from "platejs";

import type { BodyBlock } from "@repo/contract/workspace/derive-item";

import { blockOfElement } from "@repo/editor/headless/body/element-block";
import { bodyOfValue, editorValueOf } from "@repo/editor/headless/body/note-blocks";
import { sectioned } from "@repo/editor/headless/kits/note-section";
import { BASE_KIT } from "@repo/editor/headless/kits/base-kit";
import { schemaPairs, usedPairs } from "../../test-support/workspace-node-pairs.test-utils.ts";
import { CORPUS, LISTED, SECTIONED } from "../../test-support/stored-corpus.test-utils.ts";

const HELD = bodyOfValue(editorValueOf(SECTIONED)).blocks;

const opened = (value: readonly TElement[]) =>
  createSlateEditor({ nodeId: true, plugins: BASE_KIT, value: [...value] });

const columns = (...widths: readonly string[]) => {
  const block = blockOfElement({
    children: widths.map((width) => ({
      children: [{ children: [{ text: width }], type: "p" }],
      type: "column",
      width,
    })),
    id: "columns",
    type: "column_group",
  });

  if (block === null) {
    throw new Error("a column group the store takes");
  }

  return block;
};

describe("a note's body as an editor holds it", () => {
  it("reads every node, mark and prop the workspace persists, in order and section", () => {
    const used = new Set<string>();
    usedPairs(CORPUS, used);
    assert.deepStrictEqual(
      schemaPairs().filter((pair) => !used.has(pair)),
      [],
    );
    assert.deepStrictEqual(
      bodyOfValue(SECTIONED.map(({ block, section }) => sectioned(block, section))).blocks,
      SECTIONED,
    );
  });

  it("reads back every block an editor holds as it was opened, in order and section", () => {
    assert.ok(HELD.length > CORPUS.length / 2);
    assert.deepStrictEqual(bodyOfValue(editorValueOf(HELD)).blocks, HELD);
  });

  it("opens a block of every type with all the model lets it carry, and reads it back unchanged", () => {
    const listed = LISTED.map((block) => ({ block, section: "note" }) satisfies BodyBlock);
    assert.strictEqual(new Set(listed.map(({ block }) => block.type)).size, listed.length);
    assert.deepStrictEqual(bodyOfValue(editorValueOf(listed)).blocks, listed);
  });

  it("opens a block an editor would rewrite as the editor holds it", () => {
    const held = bodyOfValue(
      editorValueOf([
        { block: columns("40%", "60%"), section: "note" },
        { block: columns("100%"), section: "note" },
      ]),
    ).blocks;

    assert.deepStrictEqual(
      held.map(({ block }) => block.type),
      ["column_group", "p"],
    );
    assert.deepStrictEqual(held[0]?.block, columns("40%", "60%"));
  });

  it("opens in an editor that reads every block as it was opened and finds nothing to fix", () => {
    const value = editorValueOf(SECTIONED);
    const editor = opened(value);
    editor.tf.normalize({ force: true });
    assert.deepStrictEqual(editor.operations, []);
    assert.deepStrictEqual(bodyOfValue(editor.children).blocks, bodyOfValue(value).blocks);
    const raw = opened([sectioned(columns("100%"), "note")]);
    raw.tf.normalize({ force: true });
    assert.notDeepStrictEqual(raw.operations, []);
  });

  it("opens a note with no blocks as one empty paragraph of the person's", () => {
    const [only, ...rest] = bodyOfValue(editorValueOf([])).blocks;
    assert.deepStrictEqual(rest, []);
    assert.strictEqual(only?.section, "note");
    assert.partialDeepStrictEqual(only?.block, { children: [{ text: "" }], type: "p" });
    assert.strictEqual(only?.block.children.length, 1);
  });

  it("says a reading is partial when a block grew past what one block holds, never dropping it unsaid", () => {
    const editor = opened(editorValueOf([]));

    const lines = Array.from({ length: 10_000 }, (_, at) => ({
      children: [{ text: `line ${String(at).padStart(14, "0")}` }],
      type: "code_line",
    }));

    editor.tf.insertNodes({ children: lines, type: "code_block" }, { at: [1] });
    const reading = bodyOfValue(editor.children);
    assert.strictEqual(reading.kind, "partial");
    assert.deepStrictEqual(
      reading.blocks.map(({ block }) => block.type),
      ["p"],
    );
    editor.tf.removeNodes({ at: [1] });
    assert.strictEqual(bodyOfValue(editor.children).kind, "whole");
  });

  it("reads a block around a picker open in it, and leaves out what no store takes", () => {
    const editor = opened(
      editorValueOf([
        {
          block: { children: [{ text: "before after" }], id: "typed", type: "p" },
          section: "note",
        },
      ]),
    );

    editor.tf.insertNodes(
      { children: [{ text: "" }], trigger: "/", type: "slash_input" },
      { at: { offset: 7, path: [0, 0] } },
    );
    editor.tf.insertText("que", { at: [0, 1, 0], voids: true });
    editor.tf.insertNodes({ children: [{ text: "x" }], type: "not_a_block" }, { at: [1] });
    assert.strictEqual(editor.children[0]?.children.length, 3);
    assert.deepStrictEqual(bodyOfValue(editor.children).blocks, [
      {
        block: { children: [{ text: "before after" }], id: "typed", type: "p" },
        section: "note",
      },
    ]);
  });
});
