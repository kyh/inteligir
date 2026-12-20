import { deferred } from "@repo/contract/deferred";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPlateEditor } from "platejs/react";
import { KEYS } from "platejs";
import type { TElement, Value } from "platejs";

import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import {
  extractBlocksToNote,
  extractionTitle,
  selectedTopLevelPaths,
} from "@repo/editor/extract-note";
import type { FileActions } from "@repo/editor/host-io";
import { registerLiveEditor } from "@repo/editor/live-editor";
import { OpenFilePlugin } from "@repo/editor/open-file";
import { installFakeEditorHost } from "@repo/editor/test-support/fake-editor-host.test-utils";

type NewNote = Parameters<FileActions["createNote"]>[0];

const h2 = (id: string, text: string) =>
  ({ children: [{ text }], id, type: "h2" }) satisfies TElement;

const p = (id: string, text: string) =>
  ({ children: [{ text }], id, type: "p" }) satisfies TElement;

const showing = (fileId: string | null) => [
  ...EDITOR_KIT,
  OpenFilePlugin.configure({ options: { fileId } }),
];

const pill = (name: string, source: string, display: string) =>
  ({
    children: [{ text: "" }],
    display,
    name,
    source,
    type: "formulaPill",
  }) satisfies TElement;

const line = (id: string, ...pills: TElement[]) =>
  ({
    children: [{ text: `${id} ` }, ...pills.flatMap((node) => [node, { text: " " }])],
    id,
    type: "p",
  }) satisfies TElement;

const editorOver = (value: Value, fileId: string | null = "item-1", nodeId = true) => {
  const editor = createPlateEditor({ nodeId, plugins: showing(fileId), value });

  if (fileId !== null) {
    registerLiveEditor(fileId, editor);
  }

  return editor;
};

type Editor = ReturnType<typeof editorOver>;

const selectAll = (editor: Editor) => {
  editor.tf.select([]);
};

const texts = (editor: Editor) => editor.children.map((block) => editor.api.string(block));

const linkAt = (editor: Editor, at: number[]) =>
  editor.api.nodes<TElement>({ at, match: { type: KEYS.mention } }).next().value?.[0];

describe("what leaves", () => {
  it("is every top-level block the selection touches", () => {
    const editor = editorOver([h2("b1", "Plan"), p("b2", "one"), p("b3", "two"), p("b4", "three")]);
    editor.tf.select({ anchor: { offset: 1, path: [1, 0] }, focus: { offset: 1, path: [2, 0] } });
    assert.deepStrictEqual(selectedTopLevelPaths(editor), [[1], [2]]);
  });

  it("is titled by the first heading, else the first line, else not at all", () => {
    assert.strictEqual(extractionTitle([p("b1", "first line\nsecond"), h2("b2", "Plan")]), "Plan");
    assert.strictEqual(extractionTitle([p("b1", "first line\nsecond")]), "first line");
    assert.strictEqual(extractionTitle([p("b1", "a: b")]), "a: b");
    assert.strictEqual(extractionTitle([p("b1", "   ")]), "");
    assert.strictEqual(extractionTitle([p("b1", "x".repeat(100))]), "x".repeat(80));
  });
});

describe("the extract", () => {
  it("makes the note of the blocks as the file stores them, and leaves a link by id in their place", async () => {
    const made: NewNote[] = [];
    installFakeEditorHost({
      createNote: async (note) => {
        made.push(note);

        return await Promise.resolve("note-1");
      },
    });
    const editor = editorOver([h2("b1", "Plan"), p("b2", "one"), p("b3", "two")]);
    editor.tf.select({ anchor: { offset: 0, path: [1, 0] }, focus: { offset: 3, path: [2, 0] } });

    const created = await extractBlocksToNote(editor, selectedTopLevelPaths(editor));

    assert.strictEqual(created, "note-1");
    const [note] = made;
    assert.partialDeepStrictEqual(note, {
      blocks: [
        { children: [{ text: "one" }], id: "b2", type: "p" },
        { children: [{ text: "two" }], id: "b3", type: "p" },
      ],
      title: "one",
    });
    assert.deepStrictEqual(texts(editor), ["Plan", ""]);
    assert.partialDeepStrictEqual(linkAt(editor, [1]), {
      key: "note-1",
      type: KEYS.mention,
      value: "one",
    });
  });

  it("leaves each note's pills showing what its own sources give", async () => {
    const made: NewNote[] = [];
    installFakeEditorHost({
      createNote: async (note) => {
        made.push(note);

        return await Promise.resolve("note-1");
      },
    });

    const editor = editorOver([
      line("kept", pill("price", "5", "5"), pill("cost", "qty*2", "6")),
      line("leaves", pill("qty", "3", "3"), pill("total", "price*qty", "15")),
    ]);

    await extractBlocksToNote(editor, [[1]]);

    assert.ok(JSON.stringify(made[0]?.blocks).includes('"display":"price*qty","name":"total"'));
    assert.ok(JSON.stringify(made[0]?.blocks).includes('"display":"3","name":"qty"'));
    assert.ok(JSON.stringify(editor.children[0]).includes('"display":"qty*2","name":"cost"'));
    editor.undo();
    assert.ok(JSON.stringify(editor.children[0]).includes('"display":"6","name":"cost"'));
  });

  it("makes a note with no title of blocks with no words, and links it by id", async () => {
    const made: NewNote[] = [];
    installFakeEditorHost({
      createNote: async (note) => {
        made.push(note);

        return await Promise.resolve("note-1");
      },
    });
    const editor = editorOver([h2("b1", "Plan"), p("b2", "   ")]);

    await extractBlocksToNote(editor, [[1]]);

    assert.partialDeepStrictEqual(made, [{ title: "" }]);
    assert.partialDeepStrictEqual(linkAt(editor, [1]), {
      key: "note-1",
      type: KEYS.mention,
      value: "",
    });
  });

  it("undoes the removal and the link together", async () => {
    installFakeEditorHost();
    const editor = editorOver([h2("b1", "Plan"), p("b2", "one"), p("b3", "two")]);
    editor.tf.select({ anchor: { offset: 0, path: [1, 0] }, focus: { offset: 0, path: [2, 0] } });
    await extractBlocksToNote(editor, selectedTopLevelPaths(editor));
    assert.strictEqual(editor.children.length, 2);
    editor.undo();
    assert.deepStrictEqual(texts(editor), ["Plan", "one", "two"]);
  });

  it("takes back the removal and the link in one undo, and leaves the typing just before it", async () => {
    installFakeEditorHost();
    const editor = editorOver([h2("b1", "Plan"), p("b2", "one"), p("b3", "two")]);
    editor.tf.insertText("!", { at: editor.api.end([0]) });

    await extractBlocksToNote(editor, [[1], [2]]);
    assert.strictEqual(editor.children.length, 2);

    editor.undo();
    assert.deepStrictEqual(texts(editor), ["Plan!", "one", "two"]);
  });

  it("refuses a block no file can store yet", async () => {
    const { calls } = installFakeEditorHost();

    const editor = editorOver(
      [h2("b1", "Plan"), { children: [{ text: "no id" }], type: "p" }],
      "item-1",
      false,
    );

    selectAll(editor);

    assert.strictEqual(await extractBlocksToNote(editor, selectedTopLevelPaths(editor)), null);
    assert.deepStrictEqual(calls, []);
    assert.deepStrictEqual(texts(editor), ["Plan", "no id"]);
  });

  it("follows the blocks when the file moves them while the note is made", async () => {
    const create = deferred<string>();
    installFakeEditorHost({ createNote: async () => await create.promise });
    const editor = editorOver([h2("b1", "Plan"), p("b2", "one"), p("b3", "two")]);
    editor.tf.select({ anchor: { offset: 0, path: [1, 0] }, focus: { offset: 3, path: [2, 0] } });

    const extracting = extractBlocksToNote(editor, selectedTopLevelPaths(editor));
    editor.tf.insertNodes(p("b0", "typed above"), { at: [0] });
    create.resolve("made");

    assert.strictEqual(await extracting, "made");
    assert.deepStrictEqual(texts(editor), ["typed above", "Plan", ""]);
    assert.partialDeepStrictEqual(linkAt(editor, [2]), { key: "made", value: "one" });
  });

  it("keeps the note but leaves the file alone when the blocks changed meanwhile", async () => {
    const edits: ((editor: Editor) => void)[] = [
      (editor) => {
        editor.tf.insertText("!", { at: { offset: 3, path: [1, 0] } });
      },
      (editor) => {
        editor.tf.removeNodes({ at: [2] });
      },
    ];

    for (const edit of edits) {
      const create = deferred<string>();
      installFakeEditorHost({ createNote: async () => await create.promise });
      const editor = editorOver([h2("b1", "Plan"), p("b2", "one"), p("b3", "two")]);
      editor.tf.select({ anchor: { offset: 0, path: [1, 0] }, focus: { offset: 3, path: [2, 0] } });

      const extracting = extractBlocksToNote(editor, selectedTopLevelPaths(editor));
      edit(editor);
      const after = JSON.stringify(editor.children);
      create.resolve("made");

      assert.strictEqual(await extracting, null);
      assert.strictEqual(JSON.stringify(editor.children), after);
    }
  });

  it("changes nothing when the note is not made, nothing is selected or the editor answers for no file", async () => {
    installFakeEditorHost({
      createNote: async () => await Promise.reject(new Error("the workspace is unreachable")),
    });
    const editor = editorOver([p("b1", "only")]);
    editor.tf.select({ anchor: { offset: 0, path: [0, 0] }, focus: { offset: 2, path: [0, 0] } });
    const before = JSON.stringify(editor.children);
    assert.strictEqual(await extractBlocksToNote(editor, selectedTopLevelPaths(editor)), null);
    assert.strictEqual(await extractBlocksToNote(editor, []), null);
    assert.strictEqual(JSON.stringify(editor.children), before);

    const { calls } = installFakeEditorHost();
    const unheld = editorOver([p("b1", "only")], null);
    selectAll(unheld);
    assert.strictEqual(await extractBlocksToNote(unheld, selectedTopLevelPaths(unheld)), null);
    const held = createPlateEditor({ plugins: showing("item-1"), value: [p("b1", "only")] });
    selectAll(held);
    assert.strictEqual(await extractBlocksToNote(held, selectedTopLevelPaths(held)), null);
    assert.deepStrictEqual(calls, []);
  });
});
