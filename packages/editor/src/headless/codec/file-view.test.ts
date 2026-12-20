import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeApi } from "platejs";
import type { TElement } from "platejs";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type {
  WorkspaceBlock,
  WorkspaceNode,
  WorkspaceSection,
} from "@repo/contract/workspace/workspace-nodes";

import { parseMarkdownSections } from "./markdown-doc.ts";
import { editFileView } from "../body/file-edit.ts";
import type { EditPorts } from "../body/file-edit.ts";
import { fileView, viewPage } from "./file-view.ts";

const line = (text: string) => ({ children: [{ text }], type: "p" }) satisfies WorkspaceNode;

const paragraph = (id: string, text: string) =>
  ({
    children: [{ text }],
    id,
    type: "p",
  }) satisfies WorkspaceBlock;

const bullet = (id: string, text: string) =>
  ({
    children: [{ text }],
    id,
    indent: 1,
    listStyleType: "disc",
    type: "p",
  }) satisfies WorkspaceBlock;

const toggle = (id: string) =>
  ({
    children: [line("Summary"), line("hidden")],
    id,
    type: "toggle",
  }) satisfies WorkspaceBlock;

const columns = (id: string, inner: WorkspaceNode[]) =>
  ({
    children: [
      { children: inner, type: "column" },
      { children: [line("right")], type: "column" },
    ],
    id,
    type: "column_group",
  }) satisfies WorkspaceBlock;

const stored = (block: WorkspaceBlock, section: WorkspaceSection) =>
  ({ block, section }) satisfies BodyBlock;

const VIEW_PORTS = { title: () => null };

const unbounded = (from: number, count: number) => ({
  count,
  from,
  maxChars: Number.POSITIVE_INFINITY,
});

const editPorts = () => {
  let minted = 0;

  return {
    fileKind: () => null,
    fileByTitle: () => null,
    newBlockId: () => {
      minted += 1;

      return `new${String(minted)}`;
    },
    title: () => null,
  } satisfies EditPorts;
};

const words = (blocks: readonly TElement[] | null) =>
  (blocks ?? []).map((block) => `${block.type}:${NodeApi.string(block)}`);

const sectionsOf = (md: string) => {
  const read = parseMarkdownSections(md);

  if (!read.ok) {
    throw new Error(`the view did not read: ${read.reason.kind}`);
  }

  return { article: words(read.sections.article), note: words(read.sections.note) };
};

const withPage = (page: WorkspaceBlock) =>
  [
    stored(paragraph("n1", "my note"), "note"),
    stored(page, "article"),
    stored(paragraph("a2", "after it"), "article"),
  ] satisfies BodyBlock[];

describe("the article's fence", () => {
  for (const [_name, page, opening, read] of [
    ["a paragraph", paragraph("a1", "words"), ":::article", "p:words"],
    ["a toggle", toggle("a1"), "::::article", "toggle:Summaryhidden"],
    ["columns", columns("a1", [line("left")]), ":::::article", "column_group:leftright"],
    [
      "a toggle in a column",
      columns("a1", [{ children: [line("Summary"), line("hidden")], type: "toggle" }]),
      "::::::article",
      "column_group:Summaryhiddenright",
    ],
  ] as const) {
    it(`outgrows every fence in a page holding ${_name}`, () => {
      const view = fileView(withPage(page), VIEW_PORTS);
      assert.ok(view.markdown.split("\n").includes(opening));
      assert.deepStrictEqual(sectionsOf(view.markdown), {
        article: [read, "p:after it"],
        note: ["p:my note"],
      });
    });
  }

  it("holds a page with no note before it", () => {
    const view = fileView([stored(toggle("a1"), "article")], VIEW_PORTS);
    assert.strictEqual(view.markdown.startsWith("::::article\n"), true);
    assert.deepStrictEqual(sectionsOf(view.markdown), {
      article: ["toggle:Summaryhidden"],
      note: [],
    });
  });

  it("opens and closes a page of the article's blocks, so it reads as the page it is", () => {
    const page = viewPage(withPage(toggle("a1")), VIEW_PORTS, unbounded(1, 1));
    assert.partialDeepStrictEqual(page, { from: 1, to: 2, total: 3 });
    assert.deepStrictEqual(sectionsOf(page.markdown), {
      article: ["toggle:Summaryhidden"],
      note: [],
    });
  });

  it("turns down an edit of the article, which is the page as it was read", () => {
    assert.deepStrictEqual(
      editFileView(
        withPage(toggle("a1")),
        [{ newText: "hidden, edited", oldText: "hidden" }],
        editPorts(),
      ),
      { kind: "refused", refusal: { edit: 0, kind: "section" } },
    );
  });
});

const nested = (indent: number) =>
  [
    stored(paragraph("p1", "before"), "note"),
    stored(bullet("a1", "one"), "note"),
    stored(
      {
        children: [{ children: [{ text: "x" }], type: "code_line" }],
        id: "a2",
        indent,
        type: "code_block",
      },
      "note",
    ),
    stored(bullet("a3", "two"), "note"),
    stored(paragraph("p2", "after"), "note"),
  ] satisfies BodyBlock[];

describe("a list run", () => {
  for (const indent of [1, 2]) {
    it(`holds a block nested under it at indent ${indent} as one group`, () => {
      const view = fileView(nested(indent), VIEW_PORTS);
      assert.deepStrictEqual(
        view.groups.map((group) => group.blocks.map((block) => block.id)),
        [["p1"], ["a1", "a2", "a3"], ["p2"]],
      );

      for (const group of view.groups) {
        assert.strictEqual(
          view.markdown.slice(group.start, group.start + group.text.length),
          group.text,
        );
      }

      assert.deepStrictEqual(sectionsOf(view.markdown).note, [
        "p:before",
        "p:one",
        "code_block:x",
        "p:two",
        "p:after",
      ]);
    });
  }

  it("pages a paragraph beside one on its own", () => {
    assert.deepStrictEqual(viewPage(nested(1), VIEW_PORTS, unbounded(4, 1)), {
      from: 4,
      markdown: "after\n",
      to: 5,
      total: 5,
    });
    assert.partialDeepStrictEqual(viewPage(nested(1), VIEW_PORTS, unbounded(2, 1)), {
      from: 1,
      to: 4,
    });
  });
});

const linking = (id: string) =>
  stored(
    {
      children: [
        { text: "See " },
        { children: [{ text: "" }], key: id, type: "mention", value: id },
        { text: "." },
      ],
      id: `p-${id}`,
      type: "p",
    },
    "note",
  );

const askingPorts = () => {
  const asked: string[] = [];

  const title = (id: string) => {
    asked.push(id);

    return `Item ${id}`;
  };

  return { asked, ports: { title } };
};

describe("a page under a budget", () => {
  it("ends before the group that would pass it, writing each group once", () => {
    const blocks = ["a", "b", "c", "d", "e"].map(linking);
    const two = viewPage(blocks, askingPorts().ports, unbounded(0, 2));
    const { asked, ports } = askingPorts();
    assert.deepStrictEqual(
      viewPage(blocks, ports, { count: 5, from: 0, maxChars: two.markdown.length }),
      two,
    );
    assert.deepStrictEqual(asked, ["a", "b", "c"]);
  });

  for (const [_name, blocks] of [
    ["a note", nested(1)],
    ["a note and a page", withPage(toggle("a1"))],
  ] as const) {
    it(`measures a page of ${_name} as it writes it, every line and fence`, () => {
      const ends = fileView(blocks, VIEW_PORTS).groups.map(
        (group) => blocks.findIndex(({ block }) => block === group.blocks.at(-1)) + 1,
      );

      for (const [held, to] of ends.entries()) {
        const page = viewPage(blocks, VIEW_PORTS, unbounded(0, to));
        const budget = { count: blocks.length, from: 0, maxChars: page.markdown.length };
        assert.deepStrictEqual(viewPage(blocks, VIEW_PORTS, budget), page);
        const under = viewPage(blocks, VIEW_PORTS, { ...budget, maxChars: budget.maxChars - 1 });
        assert.strictEqual(under.to, held === 0 ? to : ends[held - 1]);
      }
    });
  }

  it("holds one group alone past it, a list whole with what nests under it", () => {
    const page = viewPage(nested(1), VIEW_PORTS, { count: 5, from: 2, maxChars: 1 });
    assert.partialDeepStrictEqual(page, { from: 1, to: 4 });
    assert.deepStrictEqual(sectionsOf(page.markdown).note, ["p:one", "code_block:x", "p:two"]);
  });
});
