import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { ElementApi } from "platejs";
import type { Descendant, Value } from "platejs";
import { createPlateEditor } from "platejs/react";

import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { lockedBlockTypes } from "@repo/editor/nodes/rich-block-lock";
import { parseMarkdown, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { rewrite } from "@repo/editor/test-support/markdown-meaning.test-utils";
import { GROUPS } from "@repo/editor/slash-items";
import type { SlashItem } from "@repo/editor/slash-items";

const typesIn: (nodes: readonly Descendant[], wanted: ReadonlySet<string>) => string[] = (
  nodes: readonly Descendant[],
  wanted: ReadonlySet<string>,
) =>
  nodes.flatMap((node) => {
    if (!ElementApi.isElement(node)) {
      return [];
    }

    return wanted.has(node.type) ? [node.type] : typesIn(node.children, wanted);
  });

const START_LINES = new Map<string, string>([
  ["after text", "x"],
  ["on an empty line", ""],
]);

const editorAt = (text: string) => {
  const value: Value = [{ children: [{ text }], type: "p" }];
  const editor = createPlateEditor({ plugins: EDITOR_KIT, value });
  editor.tf.select(editor.api.end([0]));

  return editor;
};

const writtenBy = (item: SlashItem, text: string) => {
  const editor = editorAt(text);
  item.onSelect(editor);

  return serializeNote(editor);
};

const ROWS = GROUPS.flatMap(({ group, items }) =>
  items.map((item) => ({ item, row: `${group} › ${item.label}` })),
);

describe("every slash row inserts a modeled construct", () => {
  for (const [where, text] of START_LINES) {
    for (const { item, row } of ROWS) {
      it(`${row}, ${where}`, () => {
        const md = writtenBy(item, text);

        const parsed = parseMarkdown(md);
        assert.strictEqual(parsed.ok, true, md);
        assert.doesNotMatch(md, /\\:|\\\[\\\[/u);
        assert.strictEqual(rewrite(md), md, md);
      });
    }
  }
});

describe("a row is a rich block exactly when it inserts a block the lock holds", () => {
  for (const { item, row } of ROWS) {
    it(row, () => {
      const editor = editorAt("");
      item.onSelect(editor);
      const locked = typesIn(editor.children, lockedBlockTypes(editor));
      assert.strictEqual(item.richBlock === true, locked.length > 0, item.label);
    });
  }
});

describe("no two slash rows write the same bytes", () => {
  beforeEach(() => {
    mock.timers.enable({
      apis: ["setInterval", "setTimeout", "setImmediate", "Date"],
      now: Date.UTC(2026, 5, 15, 12),
    });
  });
  afterEach(() => {
    mock.timers.reset();
  });

  for (const [where, text] of START_LINES) {
    it(where, () => {
      const untouched = serializeNote(editorAt(text));
      const rowsByBytes = new Map<string, string[]>();

      for (const { group, items } of GROUPS) {
        for (const item of items) {
          const md = writtenBy(item, text);

          // a row that opens a picker writes nothing until something is picked
          if (md === untouched || md === "") {
            continue;
          }

          rowsByBytes.set(md, [...(rowsByBytes.get(md) ?? []), `${group} › ${item.label}`]);
        }
      }

      const shared = [...rowsByBytes.values()].filter((rows) => rows.length > 1);
      assert.deepStrictEqual(shared, [], `rows that write identical markdown ${where}`);
    });
  }
});
