import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ElementApi, KEYS, createSlateEditor } from "platejs";

import {
  absorbRacedComboboxText,
  cancelComboboxInput,
  commitComboboxInput,
  racedComboboxText,
  reconcileInsertionCaret,
} from "@repo/editor/headless/combobox-input";
import { FORMULA_INPUT_KEY } from "@repo/editor/headless/formula-input-key";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { serializeNote } from "@repo/editor/headless/codec/markdown-doc";

const makeEditor = (...texts: string[]) =>
  createSlateEditor({
    plugins: EDITOR_KIT,
    value: texts.map((text) => ({ children: [{ text }], type: "p" })),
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

const openCombobox = (editor: Editor, trigger: string, type: string) => {
  const end = editor.api.end([0]);

  if (!end) {
    throw new Error("no end point");
  }

  editor.tf.select(end);
  editor.tf.insertText(trigger);
  const element = findByType(editor, type);

  if (!element) {
    throw new Error(`trigger '${trigger}' did not insert a ${type} element`);
  }

  return element;
};

describe("inline combobox cancel safety (the about:blank crash class)", () => {
  it("escape cancel restores the trigger + query bytes", () => {
    const editor = makeEditor("hello ");
    const element = openCombobox(editor, "/", KEYS.slashInput);
    cancelComboboxInput(editor, element, { cause: "escape", restoreText: "/tada" });
    assert.strictEqual(out(editor), "hello /tada\n");
    assert.strictEqual(findByType(editor, KEYS.slashInput), null);
  });

  it("survives the crash recipe: escape cancel → 10 rapid undos, ×5 runs", () => {
    for (let run = 0; run < 5; run += 1) {
      const editor = makeEditor("hello ");
      const seed = out(editor);
      const element = openCombobox(editor, "/", KEYS.slashInput);
      cancelComboboxInput(editor, element, { cause: "escape", restoreText: "/tada" });
      assert.doesNotThrow(() => {
        for (let i = 0; i < 10; i += 1) {
          editor.undo();
        }
      });
      assert.strictEqual(out(editor), seed);
      assert.strictEqual(findByType(editor, KEYS.slashInput), null);
    }
  });

  it("survives undo/redo interleaving after a cancel", () => {
    const editor = makeEditor("hello ");
    const element = openCombobox(editor, "/", KEYS.slashInput);
    cancelComboboxInput(editor, element, { cause: "escape", restoreText: "/tada" });
    assert.doesNotThrow(() => {
      for (let i = 0; i < 5; i += 1) {
        editor.undo();
        editor.redo();
        editor.undo();
        editor.undo();
        editor.redo();
        editor.redo();
      }
    });
    assert.strictEqual(out(editor), "hello /tada\n");
  });

  it("cancel after an undo removed the element is a strict no-op", () => {
    const editor = makeEditor("hello ");
    const element = openCombobox(editor, "/", KEYS.slashInput);

    while (findByType(editor, KEYS.slashInput)) {
      editor.undo();
    }

    const before = out(editor);
    assert.doesNotThrow(() => {
      cancelComboboxInput(editor, element, { cause: "deselect", restoreText: "/tada" });
    });
    assert.strictEqual(out(editor), before);
  });

  it("backspace cancel deletes the trigger too", () => {
    const editor = makeEditor("hello ");
    const seed = out(editor);
    const element = openCombobox(editor, "/", KEYS.slashInput);
    cancelComboboxInput(editor, element, { cause: "backspace", restoreText: "/" });
    assert.strictEqual(out(editor), seed);
  });

  for (const [cause, text, offset] of [
    ["escape", "hello /tada", 11],
    ["arrowRight", "hello /tada", 11],
    ["arrowLeft", "hello /tada", 6],
    ["backspace", "hello ", 6],
  ] as const) {
    it(`a ${cause} cancel leaves the caret at ${String(offset)} of ${JSON.stringify(text)}`, () => {
      const editor = makeEditor("hello ");
      const element = openCombobox(editor, "/", KEYS.slashInput);
      cancelComboboxInput(editor, element, { cause, restoreText: "/tada" });
      assert.strictEqual(editor.api.string([0]), text);
      assert.deepStrictEqual(editor.selection, {
        anchor: { offset, path: [0, 0] },
        focus: { offset, path: [0, 0] },
      });
    });
  }

  for (const [where, made] of [
    ["in another block", { offset: 3, path: [1, 0] }],
    ["before the picker", { offset: 2, path: [0, 0] }],
  ] as const) {
    it(`a deselect cancel restores the text and keeps a selection made ${where}`, () => {
      const editor = makeEditor("hello ", "second line");
      const element = openCombobox(editor, "/", KEYS.slashInput);
      const point = { offset: made.offset, path: [...made.path] };
      editor.tf.select(point);
      cancelComboboxInput(editor, element, { cause: "deselect", restoreText: "/tada" });
      assert.strictEqual(out(editor), "hello /tada\n\nsecond line\n");
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point });
    });
  }

  it("commit removes the element and survives undo spam", () => {
    const editor = makeEditor("hello ");
    const element = openCombobox(editor, "/", KEYS.slashInput);
    commitComboboxInput(editor, element);
    const end = editor.api.end([0]);

    if (!end) {
      throw new Error("no end point");
    }

    editor.tf.insertText("done", { at: end });
    assert.strictEqual(out(editor), "hello done\n");
    assert.doesNotThrow(() => {
      for (let i = 0; i < 10; i += 1) {
        editor.undo();
      }

      for (let i = 0; i < 10; i += 1) {
        editor.redo();
      }
    });
    assert.strictEqual(out(editor), "hello done\n");
  });

  it("commit after external removal is a no-op", () => {
    const editor = makeEditor("hello ");
    const element = openCombobox(editor, "/", KEYS.slashInput);

    while (findByType(editor, KEYS.slashInput)) {
      editor.undo();
    }

    assert.doesNotThrow(() => {
      commitComboboxInput(editor, element);
    });
  });

  for (const [trigger, type] of [
    ["/", KEYS.slashInput],
    ["[[", KEYS.mentionInput],
    ["{{", FORMULA_INPUT_KEY],
  ] as const) {
    it(`lands a key typed after ${trigger}, before its input has focus, in the element`, () => {
      const editor = makeEditor("");
      editor.tf.select({ offset: 0, path: [0, 0] });

      for (const char of `${trigger}h2`) {
        editor.tf.insertText(char);
      }

      const element = findByType(editor, type);
      assert.strictEqual(element ? racedComboboxText(element) : null, "h2");
    });
  }

  it("absorbs keystrokes that raced into the element's hidden text child", () => {
    const editor = makeEditor("");
    const element = openCombobox(editor, "/", KEYS.slashInput);
    const path = editor.api.findPath(element);

    if (!path) {
      throw new Error("element path missing");
    }

    editor.tf.select({ offset: 0, path: [...path, 0] });
    editor.tf.insertText("t");
    const raced = findByType(editor, KEYS.slashInput);
    assert.strictEqual(raced ? racedComboboxText(raced) : "", "t");

    if (!raced) {
      throw new Error("element missing");
    }

    assert.strictEqual(absorbRacedComboboxText(editor, raced), "t");
    const cleared = findByType(editor, KEYS.slashInput);
    assert.strictEqual(cleared ? racedComboboxText(cleared) : "?", "");

    if (!cleared) {
      throw new Error("element missing");
    }

    cancelComboboxInput(editor, cleared, { cause: "escape", restoreText: "/tada" });
    assert.strictEqual(out(editor), "/tada\n");
    assert.doesNotThrow(() => {
      for (let i = 0; i < 10; i += 1) {
        editor.undo();
      }

      for (let i = 0; i < 10; i += 1) {
        editor.redo();
      }
    });
    assert.strictEqual(out(editor), "/tada\n");
  });
});

describe("reconcileInsertionCaret (the first-commit caret quirk)", () => {
  it("moves a caret stranded before the first typed char", () => {
    assert.strictEqual(reconcileInsertionCaret("", "d", 0), 1);
    assert.strictEqual(reconcileInsertionCaret("", "t", 0), 1);
  });

  it("assembles 'deep' and 'tada' across the exact first-char sequence", () => {
    for (const word of ["deep", "tada"]) {
      let value = "";
      let caret = 0;

      for (const [i, char] of [...word].entries()) {
        const next = value.slice(0, caret) + char + value.slice(caret);
        const reported = i === 0 ? caret : caret + 1;
        caret = reconcileInsertionCaret(value, next, reported) ?? reported;
        value = next;
      }

      assert.strictEqual(value, word);
      assert.strictEqual(caret, word.length);
    }
  });

  it("moves a stranded caret for multi-char and mid-string commits", () => {
    assert.strictEqual(reconcileInsertionCaret("", "deep", 0), 4);
    assert.strictEqual(reconcileInsertionCaret("ab", "aXb", 1), 2);
  });

  it("never fights a consistent native caret", () => {
    assert.strictEqual(reconcileInsertionCaret("", "d", 1), null);
    assert.strictEqual(reconcileInsertionCaret("de", "dee", 3), null);
    assert.strictEqual(reconcileInsertionCaret("ab", "aXb", 2), null);
  });

  it("repeated characters read both ways — trust the browser", () => {
    assert.strictEqual(reconcileInsertionCaret("aa", "aaa", 1), null);
    assert.strictEqual(reconcileInsertionCaret("aa", "aaa", 2), null);
  });

  it("ignores deletions, replacements, and missing carets", () => {
    assert.strictEqual(reconcileInsertionCaret("de", "d", 1), null);
    assert.strictEqual(reconcileInsertionCaret("abc", "aXbYc", 1), null);
    assert.strictEqual(reconcileInsertionCaret("", "d", null), null);
  });
});
