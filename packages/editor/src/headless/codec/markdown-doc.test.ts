import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { serializeMd } from "@platejs/markdown";
import { createSlateEditor } from "platejs";

import { BASE_KIT } from "@repo/editor/headless/kits/base-kit";
import { MD_STRINGIFY } from "@repo/editor/headless/markdown/md-plugins";

import { generateLongNote } from "../../test-support/markdown-doc-generator.test-utils.ts";
import { lettersKept, parseMarkdown } from "./markdown-doc.ts";

describe(lettersKept.name, () => {
  it("is the share of the source's letters and digits the written text still holds", () => {
    assert.strictEqual(lettersKept("A page, of 12 words!", "a PAGE of 12 words"), 1);
    assert.strictEqual(lettersKept("a&nbsp;b and a &mdash; b", "a b and a — b"), 7 / 16);
  });

  it("does not pay a dropped letter back with one the writer added", () => {
    assert.strictEqual(lettersKept("abc", "abzzz"), 2 / 3);
  });

  it("holds a source with no letters as kept whole", () => {
    assert.strictEqual(lettersKept(" … ", ""), 1);
  });
});

describe("the codec's serializer", () => {
  it("resolves no plugin for a mark the editor does not register", () => {
    const parsed = parseMarkdown(generateLongNote(704, 200));
    assert.ok(parsed.ok);

    const editor = createSlateEditor({ plugins: BASE_KIT, value: parsed.value });
    const asked: string[] = [];
    const { getPlugin } = editor;

    const recorded: typeof getPlugin = (plugin) => {
      asked.push(plugin.key);

      return getPlugin(plugin);
    };

    editor.getPlugin = recorded;
    serializeMd(editor, { remarkStringifyOptions: MD_STRINGIFY });
    assert.ok(asked.length > 0);

    const unregistered = [...new Set(asked.filter((key) => !(key in editor.plugins)))];

    assert.deepStrictEqual(
      unregistered,
      [],
      `serializing resolved a plugin for ${unregistered.join(", ")}, keys no plugin registers; each is two deep merges per text node (patches/@platejs__core@53.5.2.patch)`,
    );
  });
});
