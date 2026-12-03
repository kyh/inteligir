import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ElementApi, KEYS, createSlateEditor } from "platejs";

import { cancelComboboxInput, commitComboboxInput } from "@repo/editor/headless/combobox-input";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { createAndLink, insertPageLink } from "@repo/editor/mention/mention-insert";
import { installFakeEditorHost } from "@repo/editor/test-support/fake-editor-host.test-utils";

const makeEditor = (text: string) =>
  createSlateEditor({
    plugins: EDITOR_KIT,
    value: [{ children: [{ text }], type: "p" }],
  });

type Editor = ReturnType<typeof makeEditor>;

const out = (editor: Editor) => serializeNote(editor);

const findByType = (editor: Editor, type: string) => {
  for (const [node] of editor.api.nodes({ at: [], match: { type } })) {
    if (ElementApi.isElement(node)) {
      return node;
    }
  }

  return null;
};

const typeAtEnd = (editor: Editor, ...chars: string[]) => {
  const end = editor.api.end([0]);

  if (!end) {
    throw new Error("no end point");
  }

  editor.tf.select(end);

  for (const char of chars) {
    editor.tf.insertText(char);
  }
};

const openPicker = (editor: Editor) => {
  typeAtEnd(editor, "[", "[");
  const element = findByType(editor, KEYS.mentionInput);

  if (!element) {
    throw new Error("[[ did not open Plate's mention input");
  }

  return element;
};

describe("[[ opens Plate's mention input", () => {
  it("on the second [, the first staying the text typed", () => {
    const editor = makeEditor("see ");
    assert.partialDeepStrictEqual(openPicker(editor), { trigger: "[", type: KEYS.mentionInput });
    assert.strictEqual(editor.api.string([0]), "see [");
  });

  it("not on a single [, which stays plain text", () => {
    const editor = makeEditor("see ");
    typeAtEnd(editor, "[");
    assert.strictEqual(findByType(editor, KEYS.mentionInput), null);
    assert.strictEqual(out(editor), "see \\[\n");
  });

  it("not on an @, which stays the character typed", () => {
    const editor = makeEditor("see ");
    typeAtEnd(editor, "@");
    assert.strictEqual(findByType(editor, KEYS.mentionInput), null);
    assert.strictEqual(editor.api.string([0]), "see @");
  });
});

const PLAN = "0190a000-0000-7000-8000-000000000001";

describe("picker completion", () => {
  it("links a picked item by its id, with the title it goes by, consuming the literal [", () => {
    const editor = makeEditor("see ");
    const element = openPicker(editor);
    commitComboboxInput(editor, element, false);
    insertPageLink(editor, { id: PLAN, title: "Plan" });
    assert.partialDeepStrictEqual(findByType(editor, KEYS.mention), { key: PLAN, value: "Plan" });
    assert.strictEqual(out(editor), `see [Plan](mention:${PLAN})\n`);
  });

  it("leaves a `!` before the `[[` the text it is", () => {
    const editor = makeEditor("see !");
    const element = openPicker(editor);
    commitComboboxInput(editor, element, false);
    insertPageLink(editor, { id: PLAN, title: "Plan" });
    assert.strictEqual(out(editor), `see \\![Plan](mention:${PLAN})\n`);
  });

  it("keeps typing after completion in the text flow (caret escaped the void)", () => {
    const editor = makeEditor("");
    const element = openPicker(editor);
    commitComboboxInput(editor, element, false);
    insertPageLink(editor, { id: PLAN, title: "note" });
    editor.tf.insertText(" after");
    assert.strictEqual(out(editor), `[note](mention:${PLAN}) after\n`);
  });

  it("cancel restores the typed query as plain text", () => {
    const editor = makeEditor("see ");
    const element = openPicker(editor);
    cancelComboboxInput(editor, element, { cause: "escape", restoreText: "[quer" });
    assert.strictEqual(findByType(editor, KEYS.mentionInput), null);
    assert.strictEqual(editor.api.string([0]), "see [[quer");
  });
});

describe("a link's Create", () => {
  it("makes the note under the typed title, then links it by its id where the [[ was", async () => {
    const { calls } = installFakeEditorHost();
    const editor = makeEditor("see ");
    const element = openPicker(editor);
    commitComboboxInput(editor, element, false);
    await createAndLink(editor, "Wading birds");
    assert.deepStrictEqual(calls, [
      { action: "createNote", args: [{ blocks: [], title: "Wading birds" }] },
    ]);
    assert.strictEqual(out(editor), "see [Wading birds](mention:note-1)\n");
  });

  it("leaves the words typed as text when the note was not made", async () => {
    installFakeEditorHost({ createNote: async () => await Promise.reject(new Error("offline")) });
    const editor = makeEditor("see ");
    const element = openPicker(editor);
    commitComboboxInput(editor, element, false);
    await createAndLink(editor, "Wading birds");
    assert.strictEqual(findByType(editor, KEYS.mention), null);
    assert.strictEqual(editor.api.string([0]), "see [[Wading birds]]");
  });
});
