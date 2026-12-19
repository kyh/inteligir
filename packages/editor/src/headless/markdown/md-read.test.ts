import type { BlockContent, Root } from "mdast";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MarkdownPlugin } from "@platejs/markdown";

import { LIST_MAX_INDENT } from "@repo/contract/workspace/workspace-nodes";

import { meaningOf } from "../../test-support/markdown-meaning.test-utils.ts";
import { headlessEditor, serializeNote } from "../codec/markdown-doc.ts";
import { lfOnly, readMarkdown, readMdast } from "./md-read.ts";
import { MD_RULES } from "./md-rules.ts";

const read = (md: string) => readMarkdown(headlessEditor(), md);

const picture = {
  caption: [{ text: "alt" }],
  children: [{ text: "" }],
  type: "img",
  url: "https://e.example/a.png",
};

describe(readMarkdown.name, () => {
  it("reads markdown into the editor's blocks", () => {
    assert.deepStrictEqual(read("# Title\n\nBody.\n"), {
      ok: true,
      value: [
        { children: [{ text: "Title" }], type: "h1" },
        { children: [{ text: "Body." }], type: "p" },
      ],
    });
  });

  for (const depth of [3000, 6000, 12_000]) {
    it(`refuses ${depth} quotes deep as too deep`, () => {
      assert.deepStrictEqual(read(`${"> ".repeat(depth)}x\n`), {
        ok: false,
        reason: { kind: "too-deep" },
      });
    });
  }

  it("refuses 500 quotes deep, short of where any stack runs out", () => {
    assert.deepStrictEqual(read(`${"> ".repeat(500)}x\n`), {
      ok: false,
      reason: { kind: "too-deep" },
    });
  });

  it("refuses a list nested past what an item holds as too deep, and reads one at it", () => {
    assert.strictEqual(read(`${"- ".repeat(LIST_MAX_INDENT)}x\n`).ok, true);
    assert.deepStrictEqual(read(`${"- ".repeat(LIST_MAX_INDENT + 1)}x\n`), {
      ok: false,
      reason: { kind: "too-deep" },
    });
  });

  it("refuses a read a rule fails as failed, with the rule's error", () => {
    const editor = headlessEditor();
    const broken = new Error("the rule broke");
    editor.setOption(MarkdownPlugin, "rules", {
      ...MD_RULES,
      p: {
        deserialize: () => {
          throw broken;
        },
      },
    });
    assert.deepStrictEqual(readMarkdown(editor, "Body.\n"), {
      ok: false,
      reason: { error: broken, kind: "failed" },
    });
  });

  it("reads a file saved with CRLF line endings as the same file with LF", () => {
    const lf = "One\ntwo\n\n- a\n- b\n\n```\ncode\n```\n\n| a | b |\n| - | - |\n| 1 | 2 |\n";
    const crlf = read(lf.replaceAll("\n", "\r\n"));
    const plain = read(lf);

    if (!crlf.ok || !plain.ok) {
      throw new Error("a read refused");
    }

    assert.strictEqual(meaningOf(crlf.value), meaningOf(plain.value));
  });

  it("reads a picture inside a link as the picture, which writes back", () => {
    const badge = read("[![alt](https://e.example/a.png)](https://e.example)\n");
    assert.deepStrictEqual(badge, { ok: true, value: [picture] });

    if (!badge.ok) {
      throw new Error("the badge refused");
    }

    assert.strictEqual(
      serializeNote(headlessEditor(), badge.value),
      "![alt](https://e.example/a.png)\n",
    );
  });

  it("reads a picture anywhere in a link's words before the link, which keeps its words", () => {
    assert.deepStrictEqual(
      read("See [**bold ![alt](https://e.example/a.png) words**](https://e.example) here.\n"),
      {
        ok: true,
        value: [
          { children: [{ text: "See " }], type: "p" },
          picture,
          {
            children: [
              {
                children: [
                  { bold: true, text: "bold " },
                  { bold: true, text: " words" },
                ],
                type: "a",
                url: "https://e.example",
              },
              { text: " here." },
            ],
            type: "p",
          },
        ],
      },
    );
    assert.deepStrictEqual(read("[![alt](https://e.example/a.png) Hub](mention:hub-id)\n"), {
      ok: true,
      value: [
        picture,
        {
          children: [{ children: [{ text: "" }], key: "hub-id", type: "mention", value: " Hub" }],
          type: "p",
        },
      ],
    });
  });

  it("reads Obsidian's links only when the caller resolves them", () => {
    const md = "See [[Plan]] and [[Gone]].\n";
    const unresolved = read(md);
    assert.partialDeepStrictEqual(unresolved, {
      ok: true,
      value: [{ children: [{ text: "See [[Plan]] and [[Gone]]." }] }],
    });
    assert.ok(unresolved.ok);
    assert.deepStrictEqual(
      unresolved.value.map((block) => block.children.length),
      [1],
    );

    const resolved = readMarkdown(headlessEditor(), md, {
      wiki: (link) =>
        link.target === "Plan" ? { itemId: "plan-id", kind: "item", title: "Plan" } : null,
    });

    assert.partialDeepStrictEqual(resolved, {
      ok: true,
      value: [
        {
          children: [
            { text: "See " },
            { key: "plan-id", type: "mention", value: "Plan" },
            { text: " and [[Gone]]." },
          ],
        },
      ],
    });
    assert.ok(resolved.ok);
    assert.deepStrictEqual(
      resolved.value.map((block) => block.children.length),
      [3],
    );
  });
});

const paragraph: (value: string) => BlockContent = (value: string) =>
  ({
    children: [{ type: "text", value }],
    type: "paragraph",
  }) satisfies BlockContent;

const tree = (...children: BlockContent[]) => ({ children, type: "root" }) satisfies Root;

const quoted = (depth: number) => {
  let block = paragraph("x");

  for (let level = 0; level < depth; level += 1) {
    block = { children: [block], type: "blockquote" };
  }

  return block;
};

describe(readMdast.name, () => {
  it("reads a tree into the editor's blocks by the rules a markdown read ends in", () => {
    assert.deepStrictEqual(
      readMdast(
        headlessEditor(),
        tree(
          { children: [{ type: "text", value: "Title" }], depth: 1, type: "heading" },
          {
            children: [
              { type: "text", value: "Body with " },
              {
                children: [{ type: "text", value: "a link" }],
                type: "link",
                url: "https://a.example/",
              },
              { type: "text", value: "." },
            ],
            type: "paragraph",
          },
        ),
      ),
      {
        ok: true,
        value: [
          { children: [{ text: "Title" }], type: "h1" },
          {
            children: [
              { text: "Body with " },
              { children: [{ text: "a link" }], type: "a", url: "https://a.example/" },
              { text: "." },
            ],
            type: "p",
          },
        ],
      },
    );
  });

  for (const value of [
    '{{x}} and :date[2026-01-02] and :formula[2]{source="1+1"}',
    ":::tabs",
    "$$x$$ and [[Page]] and [Title](mention:abc)",
    "# not a heading, > not a quote, - not a list, | not | a | table |",
    "[!NOTE]",
    "<div> &copy; \\ `ticks` **stars**",
  ]) {
    it(`reads the text ${value} as that text, parsed by nothing`, () => {
      assert.deepStrictEqual(readMdast(headlessEditor(), tree(paragraph(value))), {
        ok: true,
        value: [{ children: [{ text: value }], type: "p" }],
      });
    });
  }

  it("reads a text at the root as a paragraph of its own", () => {
    assert.deepStrictEqual(
      readMdast(headlessEditor(), { children: [{ type: "text", value: "Loose." }], type: "root" }),
      { ok: true, value: [{ children: [{ text: "Loose." }], type: "p" }] },
    );
  });

  it("refuses a tree nested past what an item holds as too deep, wherever a stack would run out", () => {
    assert.strictEqual(readMdast(headlessEditor(), tree(quoted(8))).ok, true);

    for (const depth of [500, 12_000]) {
      assert.deepStrictEqual(readMdast(headlessEditor(), tree(quoted(depth))), {
        ok: false,
        reason: { kind: "too-deep" },
      });
    }
  });

  it("refuses a read a rule fails as failed, with the rule's error", () => {
    const editor = headlessEditor();
    const broken = new Error("the rule broke");
    editor.setOption(MarkdownPlugin, "rules", {
      ...MD_RULES,
      p: {
        deserialize: () => {
          throw broken;
        },
      },
    });
    assert.deepStrictEqual(readMdast(editor, tree(paragraph("Body."))), {
      ok: false,
      reason: { error: broken, kind: "failed" },
    });
  });
});

describe(lfOnly.name, () => {
  it("ends every line in LF, a lone CR included", () => {
    assert.strictEqual(lfOnly("a\r\nb\rc\nd"), "a\nb\nc\nd");
  });
});
