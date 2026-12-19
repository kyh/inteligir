import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import type { AnyPluginConfig } from "platejs";
import { createSlateEditor } from "platejs";
import { createPlateEditor } from "platejs/react";
import type { PlateEditor } from "platejs/react";

import type { BodyBlock } from "@repo/contract/workspace/derive-item";

import { bodyOfValue, editorValueOf } from "@repo/editor/headless/body/note-blocks";
import { pillEntries } from "@repo/editor/headless/formulas/pill-nodes";
import { BASE_KIT } from "@repo/editor/headless/kits/base-kit";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { TOUCH_EDITOR_KIT } from "@repo/editor/kits/touch-editor-kit";
import { installFakeEditorHost } from "@repo/editor/test-support/fake-editor-host.test-utils";

beforeEach(() => {
  installFakeEditorHost();
});

const KITS: [string, readonly AnyPluginConfig[]][] = [
  ["desktop", EDITOR_KIT],
  ["touch", TOUCH_EDITOR_KIT],
];

const SEEDED: BodyBlock[] = [
  { block: { children: [{ text: "hello" }], id: "one", type: "p" }, section: "note" },
  {
    block: {
      children: [
        { text: "sum " },
        { children: [{ text: "" }], display: "?", source: "1 + 2", type: "formulaPill" },
      ],
      id: "sum",
      type: "p",
    },
    section: "note",
  },
];

const reopened = (blocks: readonly BodyBlock[]) =>
  bodyOfValue(
    createSlateEditor({ nodeId: true, plugins: BASE_KIT, value: editorValueOf(blocks) }).children,
  ).blocks;

const mounted = (kit: readonly AnyPluginConfig[]) => {
  const device: PlateEditor = createPlateEditor({
    nodeId: true,
    plugins: [...kit],
    value: editorValueOf(SEEDED),
  });

  const agree = () => {
    const saved = bodyOfValue(device.children).blocks;
    assert.deepStrictEqual(reopened(saved), saved);
  };

  return { agree, device };
};

for (const [_, kit] of KITS) {
  describe(`the ${_} kit over a stored note`, () => {
    it("opens a stored note holding what the workspace's own editor opens, with nothing to save", () => {
      const { agree, device } = mounted(kit);
      agree();
      assert.deepStrictEqual(bodyOfValue(device.children).blocks, reopened(SEEDED));
    });

    it("stores what a person types, inserts and undoes, a pill's display with its source", () => {
      const { agree, device } = mounted(kit);

      device.tf.select(device.api.end([0]));
      device.tf.insertText(" there");
      agree();

      device.tf.insertNodes(
        {
          children: [
            {
              children: [
                { children: [{ children: [{ text: "a1" }], type: "p" }], type: "td" },
                { children: [{ children: [{ text: "b1" }], type: "p" }], type: "td" },
              ],
              type: "tr",
            },
          ],
          type: "table",
        },
        { at: [1] },
      );
      agree();
      assert.strictEqual(
        device.children.some((node) => node.type === "table"),
        true,
      );

      device.tf.setNodes({ source: "1 + 3" }, { at: pillEntries(device.children)[0]?.at });
      agree();
      assert.ok(JSON.stringify(device.children).includes('"display":"4"'));

      device.tf.undo();
      agree();
      assert.ok(JSON.stringify(device.children).includes('"display":"3","source":"1 + 2"'));
      device.tf.undo();
      agree();
      assert.strictEqual(
        device.children.some((node) => node.type === "table"),
        false,
      );
      device.tf.undo();
      agree();
      assert.strictEqual(device.api.string([0]), "hello");

      device.tf.redo();
      device.tf.redo();
      device.tf.redo();
      agree();
      assert.strictEqual(device.api.string([0]), "hello there");
      assert.strictEqual(
        device.children.some((node) => node.type === "table"),
        true,
      );
      assert.ok(JSON.stringify(device.children).includes('"display":"4","source":"1 + 3"'));
    });
  });
}
