import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { serializeMd } from "@platejs/markdown";
import { NodeApi, createSlateEditor, getEditorPlugin } from "platejs";
import type { Descendant, TElement, Value } from "platejs";

import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";

import { parseMarkdown } from "@repo/editor/headless/codec/markdown-doc";
import { MD_STRINGIFY } from "@repo/editor/headless/markdown/md-plugins";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { TagChipPlugin } from "@repo/editor/kits/tag-chip-kit";

const paragraph = (children: Descendant[]) => ({ children, type: "p" }) satisfies TElement;

const chips = (value: Value) => {
  const editor = createSlateEditor({ plugins: EDITOR_KIT, value });
  const context = getEditorPlugin(editor, TagChipPlugin);

  return [...NodeApi.texts(editor)].flatMap(([node, path]) =>
    (context.plugin.decorate?.({ ...context, entry: [node, path] }) ?? [])
      .filter((range) => Object.hasOwn(range, TagChipPlugin.key))
      .map((range) => node.text.slice(range.anchor.offset, range.focus.offset)),
  );
};

describe("the tag chips a note's text shows", () => {
  it("chips every inline tag in a paragraph", () => {
    assert.deepStrictEqual(chips([paragraph([{ text: "todo #alpha and #beta" }])]), [
      "#alpha",
      "#beta",
    ]);
  });

  it("chips no tag longer than a line, which the index reads as text", () => {
    const long = "t".repeat(ITEM_FIELD_CAPS.line + 1);
    assert.deepStrictEqual(chips([paragraph([{ text: `#alpha and #${long}` }])]), ["#alpha"]);
  });

  it("skips inline code, code blocks and link labels (index parity)", () => {
    const cases: [string, Value][] = [
      ["inline code", [paragraph([{ code: true, text: "#alpha" }])]],
      [
        "code block",
        [{ children: [{ children: [{ text: "#alpha" }], type: "code_line" }], type: "code_block" }],
      ],
      ["link label", [paragraph([{ children: [{ text: "#alpha" }], type: "a", url: "/x" }])]],
    ];

    for (const [label, value] of cases) {
      assert.deepStrictEqual(chips(value), [], label);
    }
  });

  it("serializes tag-bearing markdown to its own bytes, the decoration never reaching the value", () => {
    const src = [
      "Prose with #alpha and #a/b/c tags.",
      "",
      "`#notatag` in code, [#label](/x) in a link.",
      "",
      "```",
      "#alpha in a fence",
      "```",
      "",
      "- [ ] task #beta",
      "",
    ].join("\n");

    const parsed = parseMarkdown(src);
    assert.ok(parsed.ok);

    const editor = createSlateEditor({ plugins: EDITOR_KIT, value: parsed.value });
    assert.strictEqual(serializeMd(editor, { remarkStringifyOptions: MD_STRINGIFY }), src);
    assert.ok(!JSON.stringify(parsed.value).includes(TagChipPlugin.key));
  });
});
