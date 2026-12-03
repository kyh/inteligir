import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSlateEditor } from "platejs";

import {
  TURN_INTO,
  effectiveBlockEntry,
  moveBlocks,
  turnIntoAt,
  turnIntoBlocks,
  turnIntoOption as opt,
  turnIntoOptionFor,
  turnIntoSelection,
} from "@repo/editor/block-transforms";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { parseMarkdown, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import {
  meaningOf,
  readValue,
  rewrite,
} from "@repo/editor/test-support/markdown-meaning.test-utils";

const makeEditor = (md: string) => {
  const parsed = parseMarkdown(md);
  const value = parsed.ok ? parsed.value : [{ children: [{ text: "" }], type: "p" }];

  return createSlateEditor({ plugins: EDITOR_KIT, value });
};

type Editor = ReturnType<typeof makeEditor>;

const out = (editor: Editor) => serializeNote(editor);

describe("TURN_INTO menu (decision #8)", () => {
  it("offers exactly the locked target set, in menu order — no columns", () => {
    assert.deepStrictEqual(
      TURN_INTO.map((o) => o.id),
      [
        "text",
        "heading-1",
        "heading-2",
        "heading-3",
        "bulleted-list",
        "numbered-list",
        "todo-list",
        "quote",
        "callout",
        "code-block",
        "toggle",
      ],
    );
  });
});

describe("turnIntoAt round-trips", () => {
  it("paragraph → toggle → paragraph", () => {
    const editor = makeEditor("hello\n");
    turnIntoAt(editor, [0], opt("toggle"));
    assert.strictEqual(out(editor), ":::toggle\nhello\n:::\n");
    turnIntoAt(editor, [0], opt("text"));
    assert.strictEqual(out(editor), "hello\n");
  });

  it("toggle with a body promotes its children on unwrap", () => {
    const editor = makeEditor(":::toggle\nsummary\n\nbody\n:::\n");
    turnIntoAt(editor, [0], opt("text"));
    assert.strictEqual(out(editor), "summary\n\nbody\n");
  });

  it("paragraph → callout is a Note alert; → paragraph is no alert", () => {
    const editor = makeEditor("hello\n");
    turnIntoAt(editor, [0], opt("callout"));
    assert.strictEqual(out(editor), "> [!NOTE]\n> hello\n");
    turnIntoAt(editor, [0], opt("text"));
    assert.strictEqual(out(editor), "hello\n");
    assert.ok(!Object.hasOwn(editor.children[0] ?? {}, "alert"));
  });

  it("callout → quote drops the alert; quote → callout is a Note; an alert keeps the one it is", () => {
    const editor = makeEditor("> [!NOTE] hello\n");
    turnIntoAt(editor, [0], opt("quote"));
    assert.strictEqual(out(editor), "> hello\n");
    turnIntoAt(editor, [0], opt("callout"));
    assert.strictEqual(out(editor), "> [!NOTE]\n> hello\n");

    const tip = makeEditor("> [!TIP]\n> hello\n");
    turnIntoAt(tip, [0], opt("callout"));
    assert.strictEqual(out(tip), "> [!TIP]\n> hello\n");
  });

  for (const md of ["> One.\n>\n> Two.\n", "> [!TIP]\n> One.\n>\n> Two.\n"]) {
    it(`a quote of two paragraphs turned into another block keeps both (${JSON.stringify(md)})`, () => {
      const text = makeEditor(md);
      turnIntoAt(text, [0], opt("text"));
      assert.strictEqual(out(text), "One.\n\nTwo.\n");

      const heading = makeEditor(md);
      turnIntoAt(heading, [0], opt("heading-2"));
      assert.strictEqual(out(heading), "## One.\n\n## Two.\n");
    });
  }

  it("a quote inside a quote comes out whole", () => {
    const editor = makeEditor("> > nested\n");
    turnIntoAt(editor, [0], opt("text"));
    assert.strictEqual(out(editor), "nested\n");
  });

  for (const [id, md] of [
    ["quote", "## Heading\n\n> item typed\n"],
    ["callout", "## Heading\n\n> [!NOTE]\n> item typed\n"],
  ] as const) {
    it(`a block turned into a ${id} is the quote the reader makes, the caret still in it`, () => {
      const editor = makeEditor("## Heading\n\n- item\n");
      editor.tf.select(editor.api.end([1]));
      turnIntoSelection(editor, opt(id));
      editor.tf.insertText(" typed");
      assert.strictEqual(meaningOf(editor.children), meaningOf(readValue(md)));
      assert.strictEqual(out(editor), md);
    });
  }

  it("paragraph → code block → paragraph (multi-line)", () => {
    const editor = makeEditor("hello\n");
    turnIntoAt(editor, [0], opt("code-block"));
    assert.strictEqual(out(editor), "```\nhello\n```\n");
    turnIntoAt(editor, [0], opt("text"));
    assert.strictEqual(out(editor), "hello\n");

    const multi = makeEditor("```\nline one\nline two\n```\n");
    turnIntoAt(multi, [0], opt("text"));
    assert.strictEqual(out(multi), "line one\n\nline two\n");
  });

  it("paragraph → todo list carries checked:false (serializes as - [ ])", () => {
    const editor = makeEditor("task\n");
    turnIntoAt(editor, [0], opt("todo-list"));
    assert.strictEqual(out(editor), "- [ ] task\n");
    turnIntoAt(editor, [0], opt("text"));
    assert.strictEqual(out(editor), "task\n");
  });

  it("list → heading clears list props", () => {
    const editor = makeEditor("- item\n");
    turnIntoAt(editor, [0], opt("heading-2"));
    assert.strictEqual(out(editor), "## item\n");
  });

  it("every conversion output stays canonical (round-trip stable)", () => {
    for (const target of TURN_INTO) {
      const editor = makeEditor("hello world\n");
      turnIntoAt(editor, [0], target);
      const md = out(editor);
      assert.strictEqual(rewrite(md), md, `${target.label} output must be canonical`);
    }
  });
});

describe("turnIntoOptionFor (toolbar type indicator)", () => {
  it("identifies paragraphs, lists, quotes, callouts, toggles", () => {
    assert.strictEqual(turnIntoOptionFor({ children: [{ text: "" }], type: "p" }).id, "text");
    assert.strictEqual(
      turnIntoOptionFor({ children: [{ text: "" }], listStyleType: "todo", type: "p" }).id,
      "todo-list",
    );
    assert.strictEqual(
      turnIntoOptionFor({ children: [{ text: "plain" }], type: "blockquote" }).id,
      "quote",
    );
    assert.strictEqual(
      turnIntoOptionFor({ alert: "TIP", children: [{ text: "hi" }], type: "blockquote" }).id,
      "callout",
    );
    assert.strictEqual(
      turnIntoOptionFor({ children: [{ text: "" }], type: "toggle" }).id,
      "toggle",
    );
  });

  for (const [md, label] of [
    ["> [!NOTE]\n> One.\n>\n> Two.\n", "Callout"],
    ["> One.\n>\n> Two.\n", "Quote"],
  ] as const) {
    it(`a caret inside ${JSON.stringify(md)} reads as the block it sits in`, () => {
      const editor = makeEditor(md);
      editor.tf.select(editor.api.end([0, 1]));
      const entry = effectiveBlockEntry(editor);
      assert.strictEqual(entry && turnIntoOptionFor(entry[0]).label, label);
    });
  }
});

describe("turn into from inside a quote", () => {
  for (const [md, id, expected] of [
    ["> hi\n", "quote", "> hi typed\n"],
    ["> [!TIP]\n> hi\n", "callout", "> [!TIP]\n> hi typed\n"],
    ["> [!TIP]\n> hi\n", "quote", "> hi typed\n"],
    ["> hi\n", "callout", "> [!NOTE]\n> hi typed\n"],
    ["> [!TIP]\n> One.\n>\n> Two.\n", "text", "One.\n\nTwo. typed\n"],
  ] as const) {
    it(`${JSON.stringify(md)} turned into ${id} converts the quote, never nests one`, () => {
      const editor = makeEditor(md);
      editor.tf.select(editor.api.end([]));
      turnIntoSelection(editor, opt(id));
      editor.tf.insertText(" typed");
      assert.strictEqual(out(editor), expected);
    });
  }

  it("a selection from a quote's paragraph converts it as the block menu does, for every target", () => {
    const quoteThenP = "> One.\n>\n> Two.\n\np\n";

    for (const target of TURN_INTO) {
      const viaMenu = makeEditor(quoteThenP);
      turnIntoBlocks(viaMenu, [[0], [1]], target);
      const viaSelection = makeEditor(quoteThenP);
      turnIntoSelection(viaSelection, target, {
        anchor: { offset: 0, path: [0, 1, 0] },
        focus: { offset: 1, path: [1, 0] },
      });
      assert.strictEqual(out(viaSelection), out(viaMenu), target.label);
    }
  });
});

describe("multi-block turn into", () => {
  it("converts every named block when a code block before them splits into lines", () => {
    const editor = makeEditor("```\nl1\nl2\n```\n\np\n");
    turnIntoBlocks(editor, [[0], [1]], opt("heading-1"));
    assert.strictEqual(out(editor), "# l1\n\n# l2\n\n# p\n");
  });

  it("leaves a toggle's promoted child alone and converts the block after it", () => {
    const editor = makeEditor(":::toggle\nsummary\n\nchild\n:::\n\np\n");
    turnIntoBlocks(editor, [[0], [1]], opt("heading-2"));
    assert.strictEqual(out(editor), "## summary\n\nchild\n\n## p\n");
  });

  it("a selection across a toggle converts the toggle, its body and the block after it", () => {
    const editor = makeEditor(":::toggle\nsummary\n\nchild\n:::\n\np\n");
    turnIntoSelection(editor, opt("heading-2"), {
      anchor: { offset: 0, path: [0, 0, 0] },
      focus: { offset: 1, path: [1, 0] },
    });
    assert.strictEqual(out(editor), "## summary\n\n## child\n\n## p\n");
  });
});

describe("turn into over a code block", () => {
  const CODE_THEN_P = "```\nl1\nl2\n```\n\np\n";

  const acrossLinesAndP = {
    anchor: { offset: 0, path: [0, 0, 0] },
    focus: { offset: 1, path: [1, 0] },
  };

  it("the block menu converts the whole block", () => {
    const editor = makeEditor(CODE_THEN_P);
    turnIntoBlocks(editor, [[0], [1]], opt("quote"));
    assert.strictEqual(out(editor), "> l1\n\n> l2\n\n> p\n");
  });

  it("a selection over its lines converts it as the block menu does, for every target", () => {
    for (const target of TURN_INTO) {
      const viaMenu = makeEditor(CODE_THEN_P);
      turnIntoBlocks(viaMenu, [[0], [1]], target);
      const viaSelection = makeEditor(CODE_THEN_P);
      turnIntoSelection(viaSelection, target, acrossLinesAndP);
      assert.strictEqual(out(viaSelection), out(viaMenu), target.label);
    }
  });

  it("a caret on one line reads as the code block and converts all of it", () => {
    const editor = makeEditor(CODE_THEN_P);
    editor.tf.select({ offset: 1, path: [0, 1, 0] });
    const entry = effectiveBlockEntry(editor);
    assert.strictEqual(entry && turnIntoOptionFor(entry[0]).id, "code-block");
    turnIntoSelection(editor, opt("heading-2"));
    assert.strictEqual(out(editor), "## l1\n\n## l2\n\np\n");
  });
});

describe(moveBlocks.name, () => {
  it("moves a block up and down; no-ops at the edges", () => {
    const editor = makeEditor("one\n\ntwo\n\nthree\n");
    moveBlocks(editor, [[1]], "up");
    assert.strictEqual(out(editor), "two\n\none\n\nthree\n");
    moveBlocks(editor, [[1]], "down");
    assert.strictEqual(out(editor), "two\n\nthree\n\none\n");
    moveBlocks(editor, [[0]], "up");
    assert.strictEqual(out(editor), "two\n\nthree\n\none\n");
    moveBlocks(editor, [[2]], "down");
    assert.strictEqual(out(editor), "two\n\nthree\n\none\n");
  });

  it("moves a multi-block span as a unit", () => {
    const editor = makeEditor("one\n\ntwo\n\nthree\n\nfour\n");
    moveBlocks(editor, [[1], [2]], "up");
    assert.strictEqual(out(editor), "two\n\nthree\n\none\n\nfour\n");
    moveBlocks(editor, [[0], [1]], "down");
    assert.strictEqual(out(editor), "one\n\ntwo\n\nthree\n\nfour\n");
  });

  it("no-ops on a gapped selection rather than carrying a neighbour across the gap", () => {
    const editor = makeEditor("one\n\ntwo\n\nthree\n\nfour\n");
    moveBlocks(editor, [[0], [2]], "down");
    assert.strictEqual(out(editor), "one\n\ntwo\n\nthree\n\nfour\n");
    moveBlocks(editor, [[1], [3]], "up");
    assert.strictEqual(out(editor), "one\n\ntwo\n\nthree\n\nfour\n");
  });

  it("no-ops on a selection that spans two parents", () => {
    const md = ":::toggle\nsummary\n\nchild\n:::\n\nafter\n";
    const editor = makeEditor(md);
    moveBlocks(editor, [[0, 1], [1]], "up");
    assert.strictEqual(out(editor), md);
  });
});
