import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSlateEditor, ElementApi, KEYS, TextApi } from "platejs";
import type { Descendant } from "platejs";
import { BaseTogglePlugin } from "@platejs/toggle";

import { insertColumnGroup } from "@repo/editor/inserts/column-group";
import { insertDate } from "@repo/editor/inserts/date";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { insertEmbedFromUrl } from "@repo/editor/inserts/embed";
import { insertEquation, insertInlineEquation } from "@repo/editor/inserts/equation";
import { insertToggle } from "@repo/editor/inserts/toggle";
import { insertPageLink } from "@repo/editor/mention/mention-insert";
import { parseMarkdown, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { rewrite } from "@repo/editor/test-support/markdown-meaning.test-utils";
import { LIST_MAX_INDENT } from "@repo/contract/workspace/workspace-nodes";

const makeEditor = (md = "") => {
  const parsed = md === "" ? null : parseMarkdown(md);

  const value =
    parsed !== null && parsed.ok ? parsed.value : [{ children: [{ text: "" }], type: "p" }];

  return createSlateEditor({ plugins: EDITOR_KIT, value });
};

const out = (editor: ReturnType<typeof makeEditor>) => serializeNote(editor);

const el = (node: Descendant | undefined) => {
  if (node === undefined || !ElementApi.isElement(node)) {
    throw new Error("expected an element node");
  }

  return node;
};

describe("a list's depth", () => {
  it("stops at what an file stores, so a Tab past it leaves nothing no write can save", () => {
    const editor = createSlateEditor({
      plugins: EDITOR_KIT,
      value: [
        { children: [{ text: "x" }], indent: LIST_MAX_INDENT, listStyleType: "disc", type: "p" },
      ],
    });

    editor.tf.setNodes({ indent: LIST_MAX_INDENT + 1 }, { at: [0] });
    assert.strictEqual(el(editor.children[0]).indent, LIST_MAX_INDENT);
  });
});

describe("column normalizer (suppressed width writer)", () => {
  it("keeps bare columns bare through a forced normalize + edit", () => {
    const src = "::::columns\n:::column\nleft\n:::\n\n:::column\nright\n:::\n::::\n";
    const editor = makeEditor(src);
    editor.tf.normalize({ force: true });
    editor.tf.insertText("+", { at: { offset: 0, path: [0, 0, 0, 0] } });
    const output = out(editor);
    assert.strictEqual(
      output,
      "::::columns\n:::column\n+left\n:::\n\n:::column\nright\n:::\n::::\n",
    );
    assert.strictEqual(rewrite(output), output);
  });

  it("keeps three bare columns bare (the 33.333…% hazard)", () => {
    const src = "::::columns\n:::column\na\n:::\n\n:::column\nb\n:::\n\n:::column\nc\n:::\n::::\n";
    const editor = makeEditor(src);
    editor.tf.normalize({ force: true });
    assert.strictEqual(out(editor), src);
  });

  it("preserves authored widths without rebalancing to 100", () => {
    const src =
      '::::columns\n:::column{width="70%"}\na\n:::\n\n:::column{width="40%"}\nb\n:::\n::::\n';

    const editor = makeEditor(src);
    editor.tf.normalize({ force: true });
    assert.strictEqual(out(editor), src);
  });

  it("still dissolves a group left with a single column", () => {
    const editor = makeEditor("::::columns\n:::column\nkeep\n:::\n\n:::column\ndrop\n:::\n::::\n");
    editor.tf.removeNodes({ at: [0, 1] });
    assert.strictEqual(out(editor), "keep\n");
  });
});

describe(insertColumnGroup.name, () => {
  it("inserts bare columns whose empty form is their two markers", () => {
    const editor = makeEditor("seed\n");
    editor.tf.select(editor.api.end([0]));
    insertColumnGroup(editor, 2);
    const output = out(editor);
    assert.strictEqual(output, "seed\n\n::::columns\n:::column\n:::\n\n:::column\n:::\n::::\n");
    assert.strictEqual(rewrite(output), output);
  });

  it("a half-filled group stays canonical (one filled, one still empty)", () => {
    const editor = makeEditor("seed\n");
    editor.tf.select(editor.api.end([0]));
    insertColumnGroup(editor, 2);
    editor.tf.insertText("left cell");
    const output = out(editor);
    assert.strictEqual(
      output,
      "seed\n\n::::columns\n:::column\nleft cell\n:::\n\n:::column\n:::\n::::\n",
    );
    assert.strictEqual(rewrite(output), output);
  });

  it("inserts three bare columns for count 3", () => {
    const editor = makeEditor("seed\n");
    editor.tf.select(editor.api.end([0]));
    insertColumnGroup(editor, 3);
    assert.strictEqual((out(editor).match(/:::column\n:::/gu) ?? []).length, 3);
  });
});

const type = (editor: ReturnType<typeof makeEditor>, text: string) => {
  for (const char of text) {
    editor.tf.insertText(char);
  }
};

const PAGE = "0190a000-0000-7000-8000-000000000001";

describe("an file link typed outside the picker", () => {
  it("stays the text it is, which a save keeps as text", () => {
    const editor = makeEditor("x\n");
    editor.tf.select(editor.api.end([0]));
    editor.tf.insertText(" see [[Some Note");
    type(editor, "]]");
    assert.ok(!JSON.stringify(editor.children).includes(KEYS.mention));
    const output = out(editor);
    assert.strictEqual(output, "x see \\[\\[Some Note]]\n");
    assert.strictEqual(rewrite(output), output);
  });

  it("typing [[ char-by-char opens the autocomplete picker instead", () => {
    const editor = makeEditor("x\n");
    editor.tf.select(editor.api.end([0]));
    type(editor, " [[");
    assert.ok(JSON.stringify(editor.children).includes(KEYS.mentionInput));
  });

  it("does not fire inside code blocks", () => {
    const editor = makeEditor("```\ncode\n```\n");
    editor.tf.select(editor.api.end([0, 0]));
    type(editor, " [[not a link]]");
    assert.ok(out(editor).includes("[[not a link]]"));
    assert.ok(!JSON.stringify(el(editor.children[0])).includes(KEYS.mention));
  });

  it("leaves a lone ] alone", () => {
    const editor = makeEditor("x\n");
    editor.tf.select(editor.api.end([0]));
    type(editor, " [TODO]");
    assert.strictEqual(editor.api.string([0]), "x [TODO]");
  });

  it("never leaks zero-width spaces around file links", () => {
    const editor = makeEditor("x\n");
    editor.tf.select(editor.api.end([0]));
    editor.tf.insertText(" ");
    insertPageLink(editor, { id: PAGE, title: "a" });
    insertPageLink(editor, { id: PAGE, title: "b" });
    type(editor, " tail");
    const output = out(editor);
    assert.strictEqual(output, `x [a](mention:${PAGE})[b](mention:${PAGE}) tail\n`);
    assert.ok(!output.includes("​"));
    assert.strictEqual(rewrite(output), output);
  });

  it("still preserves a deliberately empty paragraph (ZWSP placeholder)", () => {
    const editor = makeEditor("a\n\nb\n");
    editor.tf.insertNodes({ children: [{ text: "" }], type: "p" }, { at: [1] });
    const output = out(editor);
    assert.ok(output.includes("​"));
    assert.strictEqual(rewrite(output), output);
  });
});

describe(insertToggle.name, () => {
  it("wraps the current block as the toggle summary (nested model)", () => {
    const editor = makeEditor("Summary line\n");
    editor.tf.select(editor.api.end([0]));
    insertToggle(editor);
    const output = out(editor);
    assert.strictEqual(output, ":::toggle\nSummary line\n:::\n");
    assert.strictEqual(rewrite(output), output);
  });

  it("Enter on the summary splits INSIDE the toggle (body block)", () => {
    const editor = makeEditor("Summary\n");
    editor.tf.select(editor.api.end([0]));
    insertToggle(editor);
    editor.tf.insertBreak();
    editor.tf.insertText("body");
    assert.strictEqual(out(editor), ":::toggle\nSummary\n\nbody\n:::\n");
  });

  it("Enter in a toggle with no body adds a paragraph after it, never a second toggle", () => {
    const editor = createSlateEditor({
      plugins: EDITOR_KIT,
      value: [{ children: [{ text: "" }], type: KEYS.toggle }],
    });

    editor.tf.select(editor.api.start([0]));
    editor.tf.insertBreak();
    editor.tf.insertText("after");
    assert.partialDeepStrictEqual(editor.children, [
      { children: [{ text: "" }], type: KEYS.toggle },
      { children: [{ text: "after" }], type: KEYS.p },
    ]);
  });

  it("normalizes typed-into empty toggle children into a paragraph", () => {
    const editor = makeEditor(":::toggle\n:::\n");
    editor.tf.select(editor.api.start([0]));
    editor.tf.insertText("hello");
    const output = out(editor);
    assert.strictEqual(output, ":::toggle\nhello\n:::\n");
  });

  it("leaves an untouched empty toggle as it was written", () => {
    const editor = makeEditor(":::toggle\n:::\n\ntext\n");
    editor.tf.insertText("!", { at: { offset: 4, path: [1, 0] } });
    assert.strictEqual(out(editor), ":::toggle\n:::\n\ntext!\n");
  });

  it("collapse state lives in the plugin store — flipping it never dirties bytes", () => {
    const editor = makeEditor(":::toggle\nSummary\n\nbody\n:::\n");
    const before = out(editor);
    const isOpen = (id: string) => editor.getOptions(BaseTogglePlugin).openIds?.has(id) ?? false;
    assert.strictEqual(isOpen("t1"), false);
    editor.getApi(BaseTogglePlugin).toggle.toggleIds(["t1"]);
    assert.strictEqual(isOpen("t1"), true);
    editor.getApi(BaseTogglePlugin).toggle.toggleIds(["t1"]);
    assert.strictEqual(isOpen("t1"), false);
    assert.strictEqual(out(editor), before);
    assert.strictEqual(before, ":::toggle\nSummary\n\nbody\n:::\n");
  });
});

describe("insert transforms serialize canonically", () => {
  it("insertDate writes ISO bytes", () => {
    const editor = makeEditor("x\n");
    editor.tf.select(editor.api.end([0]));
    insertDate(editor);
    const output = out(editor);
    assert.match(output, /^x:date\[\d{4}-\d{2}-\d{2}\]/u);
    assert.strictEqual(rewrite(output), output);
  });

  it("insertEquation / insertInlineEquation create texExpression nodes", () => {
    const editor = makeEditor("x\n");
    editor.tf.select(editor.api.end([0]));
    insertEquation(editor);

    const equation = editor.children.find(
      (n) => ElementApi.isElement(n) && n.type === KEYS.equation,
    );

    assert.partialDeepStrictEqual(equation, { texExpression: "" });

    const inlineHost = makeEditor("x\n");
    inlineHost.tf.select(inlineHost.api.end([0]));
    insertInlineEquation(inlineHost);
    assert.strictEqual(
      el(inlineHost.children[0]).children.some(
        (c) => ElementApi.isElement(c) && c.type === KEYS.inlineEquation,
      ),
      true,
    );
  });

  it("an empty inline equation writes nothing, and the text either side stays one run", () => {
    const editor = makeEditor("**ab**\n");
    editor.tf.select({ offset: 1, path: [0, 0] });
    insertInlineEquation(editor);
    assert.strictEqual(
      el(editor.children[0]).children.some(
        (c) => ElementApi.isElement(c) && c.type === KEYS.inlineEquation,
      ),
      true,
    );
    assert.strictEqual(out(editor), "**ab**\n");
  });

  for (const [_where, md] of [
    ["a heading", "# **ab**\n"],
    ["a list file", "- **ab**\n"],
    ["a todo", "- [ ] **ab**\n"],
  ] as const) {
    it(`an empty inline equation in ${_where} leaves one run either side`, () => {
      const editor = makeEditor(md);
      const [text] = editor.api.nodes({ at: [0], match: (node) => TextApi.isText(node) });

      if (text === undefined) {
        throw new Error("the block holds no text");
      }

      editor.tf.select({ offset: 1, path: text[1] });
      insertInlineEquation(editor);
      assert.strictEqual(
        [...editor.api.nodes({ at: [0], match: (node) => ElementApi.isElement(node) })].some(
          ([node]) => node.type === KEYS.inlineEquation,
        ),
        true,
      );
      assert.strictEqual(out(editor), md);
    });
  }

  it("equation edits serialize to $$ blocks that round-trip", () => {
    const editor = makeEditor("x\n");
    editor.tf.select(editor.api.end([0]));
    insertEquation(editor);

    const at = editor.children.findIndex(
      (n) => ElementApi.isElement(n) && n.type === KEYS.equation,
    );

    editor.tf.setNodes({ texExpression: "E = mc^2" }, { at: [at] });
    const output = out(editor);
    assert.ok(output.includes("$$\nE = mc^2\n$$"));
    assert.strictEqual(rewrite(output), output);
  });

  it("insertEmbedFromUrl routes youtube/tweet/pdf/generic to the nodes the url reads back as", () => {
    const cases: [string, string][] = [
      ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", KEYS.video],
      ["https://twitter.com/user/status/1234567890", KEYS.mediaEmbed],
      ["https://example.com/paper.pdf", KEYS.file],
      ["https://example.com/embed", KEYS.mediaEmbed],
    ];

    for (const [url, embedType] of cases) {
      const editor = makeEditor("x\n");
      editor.tf.select(editor.api.end([0]));
      insertEmbedFromUrl(editor, url);
      assert.strictEqual(
        editor.children.some((node) => ElementApi.isElement(node) && node.type === embedType),
        true,
        url,
      );
      const output = out(editor);
      assert.ok(output.includes(`![](${url})`), url);
      assert.strictEqual(rewrite(output), output, url);
      const reread = parseMarkdown(output);
      assert.strictEqual(
        reread.ok && reread.value.some((node) => node.type === embedType),
        true,
        url,
      );
    }
  });

  it("insertEmbedFromUrl refuses a url off the web, which would read back as an image", () => {
    for (const url of ["assets/report.pdf", "example.com", "www.youtube.com/watch?v=dQw4w9WgXcQ"]) {
      const editor = makeEditor("x\n");
      editor.tf.select(editor.api.end([0]));
      assert.strictEqual(insertEmbedFromUrl(editor, url), false, url);
      assert.strictEqual(out(editor), "x\n", url);
    }
  });
});
