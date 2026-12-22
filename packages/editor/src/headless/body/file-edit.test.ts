import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { BLOCK_MAX_BYTES, LIST_MAX_INDENT } from "@repo/contract/workspace/workspace-nodes";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";

import { pretendWorkspace, withoutId } from "../../test-support/codec-ports.test-utils.ts";
import { editFileView } from "./file-edit.ts";
import type { EditPorts } from "./file-edit.ts";
import { importFile } from "../codec/file-markdown.ts";
import { workspaceLinks } from "../codec/workspace-links.ts";
import { fileView, viewPage } from "../codec/file-view.ts";
import type { BodyChange } from "./body-change.ts";

const OTHER_ID = "0195f3a0-5c1e-7000-8000-0000000000c1";

const titles = new Map([[OTHER_ID, "Other note"]]);

const portsWith = () => {
  let blocks = 0;

  return {
    fileKind: () => "image",
    fileByTitle: (title) => [...titles].find(([, held]) => held === title)?.[0] ?? null,
    newBlockId: () => {
      blocks += 1;

      return `n${String(blocks)}`;
    },
    title: (fileId) => titles.get(fileId) ?? null,
  } satisfies EditPorts;
};

const askingPorts = () => {
  const asked: string[] = [];

  const ports: EditPorts = {
    ...portsWith(),
    title: (fileId) => {
      asked.push(fileId);

      return titles.get(fileId) ?? null;
    },
  };

  return { asked, ports };
};

const storedOf = (text: string) => {
  const read = importFile(
    { name: "Item", text },
    { ...pretendWorkspace().importPorts(), ...workspaceLinks(portsWith()) },
  );

  if (!read.ok) {
    throw new Error(read.reason.kind);
  }

  return [...read.file.blocks] satisfies BodyBlock[];
};

const placeAfter = (blocks: BodyBlock[], afterId: string | null, body: BodyBlock) => {
  blocks.splice(
    afterId === null ? 0 : blocks.findIndex(({ block }) => block.id === afterId) + 1,
    0,
    body,
  );
};

const applied = (blocks: readonly BodyBlock[], changes: readonly BodyChange[]) => {
  const after = [...blocks];
  const at = (id: string) => after.findIndex(({ block }) => block.id === id);

  for (const change of changes) {
    switch (change.kind) {
      case "put": {
        const index = at(change.blockId);
        const held = after[index];

        if (held !== undefined) {
          after[index] = { ...held, block: change.block };
        }

        break;
      }

      case "drop": {
        after.splice(at(change.blockId), 1);
        break;
      }

      case "insertAfter": {
        placeAfter(after, change.afterId, { block: change.block, section: change.section });
        break;
      }

      case "move": {
        const [held] = after.splice(at(change.blockId), 1);

        if (held !== undefined) {
          placeAfter(after, change.afterId, held);
        }

        break;
      }

      default: {
        throw new Error(`unexpected ${String(change satisfies never)}`);
      }
    }
  }

  return after;
};

const textOf = (blocks: readonly BodyBlock[]) => fileView(blocks, portsWith()).markdown;

const unbounded = (from: number, count: number) => ({
  count,
  from,
  maxChars: Number.POSITIVE_INFINITY,
});

const textBlocks = (blocks: readonly BodyBlock[]) =>
  fileView(blocks, portsWith())
    .groups.flatMap((group) => group.blocks)
    .map((block) => block.children.map((child) => ("text" in child ? child.text : "")).join(""));

const NOTE = [
  "# Plan",
  "",
  "First paragraph links [[Other note]] and stays.",
  "",
  "Second paragraph here.",
  "",
  "- one",
  "- two",
  "- three",
  "",
  "Last line.",
  "",
].join("\n");

const editedTo = (blocks: readonly BodyBlock[], oldText: string, newText: string) => {
  const edited = editFileView(blocks, [{ newText, oldText }], portsWith());

  if (edited.kind !== "changed") {
    throw new Error(`the edit did not apply: ${JSON.stringify(edited)}`);
  }

  return applied(blocks, edited.changes);
};

const cellsOf = (blocks: readonly BodyBlock[]) => {
  const table = blocks.find(({ block }) => block.type === "table");

  if (table === undefined || !("children" in table.block)) {
    throw new Error("no table landed");
  }

  return JSON.stringify(table.block.children.at(-1));
};

const withoutIds = (cells: string) => cells.replaceAll(/"id":"[^"]*",?/gu, "");

describe("an edit beside a pill", () => {
  const ORDER = [
    'Each :formula[5]{name="price" source="5"}.',
    "",
    "- three of them",
    '- in all :formula[15]{name="total" source="price*3"}',
    "",
  ].join("\n");

  it("leaves the pill a block of its group holds as it reads among the whole note's", () => {
    const blocks = storedOf(ORDER);

    const edited = editFileView(
      blocks,
      [{ newText: "- four of them", oldText: "- three of them" }],
      portsWith(),
    );

    assert.partialDeepStrictEqual(edited, {
      changes: [{ block: { children: [{ text: "four of them" }] }, kind: "put" }],
      kind: "changed",
    });
    assert.ok(edited.kind === "changed");
    assert.strictEqual(edited.changes.length, 1);
  });

  it("lands a pill's new source with the label it was written under, for the note to settle", () => {
    const edited = editedTo(storedOf(ORDER), 'source="price*3"', 'source="price*4"');
    assert.ok(JSON.stringify(edited).includes('"display":"15","name":"total","source":"price*4"'));
  });
});

describe("the agent's view of a file", () => {
  it("writes a link with its file's live title and id", () => {
    assert.ok(textOf(storedOf(NOTE)).includes(`[Other note](mention:${OTHER_ID})`));
  });

  it("turns down text no block can store, naming the edit, and leaves the block it would replace", () => {
    const fence = `\`\`\`inteligir-html\n${"x".repeat(BLOCK_MAX_BYTES)}\n\`\`\`\n`;
    assert.deepStrictEqual(
      editFileView(
        storedOf("One.\n\nTwo.\n"),
        [
          { newText: "Still one.", oldText: "One." },
          { newText: fence, oldText: "Two." },
        ],
        portsWith(),
      ),
      { kind: "refused", refusal: { edit: 1, kind: "unstorable" } },
    );
  });

  it("places every block where its group's text reads back as it", { timeout: 90_000 }, () => {
    const FIXTURES = fileURLToPath(new URL("../../test-support/fixtures/corpus/", import.meta.url));

    for (const file of readdirSync(FIXTURES)) {
      const blocks = storedOf(readFileSync(`${FIXTURES}${file}`, "utf-8"));
      const view = fileView(blocks, portsWith());

      for (const group of view.groups) {
        assert.notStrictEqual(group.text.trim(), "", file);
        assert.strictEqual(
          view.markdown.slice(group.start, group.start + group.text.length),
          group.text,
          file,
        );
      }

      const note = view.markdown.slice(0, view.noteEnd);
      const whole = editFileView(blocks, [{ newText: note, oldText: note }], portsWith());
      assert.deepStrictEqual(whole.kind === "changed" ? whole.changes : whole, [], file);
    }
  });

  it("pages by block range, a list kept whole", () => {
    const blocks = storedOf(NOTE);
    const page = viewPage(blocks, portsWith(), unbounded(0, 2));
    assert.partialDeepStrictEqual(page, { from: 0, to: 2, total: 7 });
    assert.strictEqual(
      page.markdown,
      `# Plan\n\nFirst paragraph links [Other note](mention:${OTHER_ID}) and stays.\n`,
    );
    assert.partialDeepStrictEqual(viewPage(blocks, portsWith(), unbounded(4, 1)), {
      from: 3,
      markdown: "- one\n- two\n- three\n",
      to: 6,
    });
  });

  it("marks a page from the article as the article", () => {
    const text = [
      "---",
      "kind: url",
      "url: https://example.com/x",
      "---",
      "",
      "My note.",
      "",
      ":::article",
      "The page.",
      ":::",
      "",
    ].join("\n");

    const blocks = storedOf(text);
    assert.strictEqual(textOf(blocks), "My note.\n\n:::article\n\nThe page.\n\n:::\n");
    assert.strictEqual(
      viewPage(blocks, portsWith(), unbounded(1, 1)).markdown,
      ":::article\n\nThe page.\n\n:::\n",
    );
  });
});

describe("an edit made on the view", () => {
  it("puts the one block it changed and leaves every other id and block alone", () => {
    const blocks = storedOf(NOTE);

    const outcome = editFileView(
      blocks,
      [{ newText: "Last line, edited.", oldText: "Last line." }],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      return;
    }

    const last = blocks.find((stored) => JSON.stringify(stored.block).includes("Last line"));
    assert.strictEqual(outcome.changes.length, 1);
    assert.partialDeepStrictEqual(outcome.changes, [{ base: last?.block, kind: "put" }]);
    const after = applied(blocks, outcome.changes);
    assert.deepStrictEqual(
      after.map(({ block }) => block.id),
      blocks.map(({ block }) => block.id),
    );
    assert.ok(textOf(after).includes("Last line, edited."));
  });

  it("inserts a new block after the one it follows", () => {
    const blocks = storedOf(NOTE);

    const outcome = editFileView(
      blocks,
      [{ newText: "and stays.\n\nA new paragraph.", oldText: "and stays." }],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.strictEqual(outcome.changes.length, 1);
    assert.partialDeepStrictEqual(outcome.changes, [
      { afterId: blocks[1]?.block.id, kind: "insertAfter" },
    ]);
    const after = applied(blocks, outcome.changes);
    const order = after.map((stored) => JSON.stringify(stored.block.children).slice(0, 30));
    assert.match(order[2] ?? "", /A new paragraph\./u);
    assert.ok(textOf(after).includes("and stays.\n\nA new paragraph.\n\nSecond"));
  });

  it("drops a block it deleted", () => {
    const blocks = storedOf(NOTE);
    const outcome = editFileView(blocks, [{ newText: "", oldText: "\n\nLast line." }], portsWith());
    assert.deepStrictEqual(
      outcome.kind === "changed" ? outcome.changes.map((change) => change.kind) : outcome,
      ["drop"],
    );
  });

  it("reads a list again whole, and puts only the file it changed", () => {
    const blocks = storedOf(NOTE);
    const outcome = editFileView(blocks, [{ newText: "- TWO", oldText: "- two" }], portsWith());

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.strictEqual(outcome.changes.length, 1);
    assert.ok(JSON.stringify(outcome.changes[0]).includes("TWO"));
  });

  it("refuses new text that nests deeper than the editor reads, losing no block", () => {
    const blocks = storedOf(NOTE);

    for (const depth of [1500, 12_000]) {
      assert.deepStrictEqual(
        editFileView(
          blocks,
          [{ newText: `${"> ".repeat(depth)}x`, oldText: "Last line." }],
          portsWith(),
        ),
        { kind: "refused", refusal: { edit: 0, kind: "too-deep" } },
        String(depth),
      );
    }
  });

  it("refuses a list nested past what the writer holds, in a few bytes as in many", () => {
    assert.deepStrictEqual(
      editFileView(
        storedOf(NOTE),
        [{ newText: `${"- ".repeat(LIST_MAX_INDENT + 1)}x`, oldText: "Last line." }],
        portsWith(),
      ),
      { kind: "refused", refusal: { edit: 0, kind: "too-deep" } },
    );
  });

  it("keeps the file a link it did not change names, and finds one written by title", () => {
    const blocks = storedOf(NOTE);

    const outcome = editFileView(
      blocks,
      [{ newText: "and also [[Other note]] here.", oldText: "and stays." }],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    const written = outcome.changes.map((change) => ("block" in change ? change.block : null));
    const links = JSON.stringify(written).match(new RegExp(OTHER_ID, "gu")) ?? [];
    assert.strictEqual(links.length, 2);
  });

  it("keeps Obsidian's `^ref`, `%%` and `==` the text they are through an edit of their block", () => {
    const blocks = storedOf(
      "Area is r ^2 and x==1==y and 50%% or 60%%\n\nEnds on r ^2\n\n^alone\n",
    );

    const outcome = editFileView(
      blocks,
      [
        { newText: "The area", oldText: "Area" },
        { newText: "Ending", oldText: "Ends" },
        { newText: "^kept", oldText: "^alone" },
      ],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.deepStrictEqual(textBlocks(applied(blocks, outcome.changes)), [
      "The area is r ^2 and x==1==y and 50%% or 60%%",
      "Ending on r ^2",
      "^kept",
    ]);
  });

  it("keeps an escape an edit writes on a line beside a `:::` line as the person's text", () => {
    const blocks = storedOf(":::toggle\nbody here\n:::\n");

    const outcome = editFileView(
      blocks,
      [{ newText: "first line\n\\==x== literal", oldText: "body here" }],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.ok(JSON.stringify(outcome.changes).includes("==x== literal"));
  });

  it("lands a web image an edit writes in a list as the embed it is", () => {
    const blocks = storedOf("One.\n\nTwo.\n");

    const outcome = editFileView(
      blocks,
      [{ newText: "- ![](https://a.b/c.png)", oldText: "Two." }],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.ok(JSON.stringify(outcome.changes).includes('"url":"https://a.b/c.png"'));
  });

  it("keeps the spellings an edit writes the text they are, the last edit's alone", () => {
    const blocks = storedOf(NOTE);

    const outcome = editFileView(
      blocks,
      [
        { newText: "and ==stays== once.", oldText: "and stays." },
        {
          newText: "and ==stays== twice %%hidden%% here. ^named",
          oldText: "and ==stays== once.",
        },
      ],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.strictEqual(outcome.changes.length, 1);
    assert.ok(
      JSON.stringify(outcome.changes[0]).includes(
        '"text":" and ==stays== twice %%hidden%% here. ^named"',
      ),
    );
  });

  it("refuses an old text it cannot place once", () => {
    const blocks = storedOf(NOTE);
    assert.partialDeepStrictEqual(
      editFileView(blocks, [{ newText: "x", oldText: "absent" }], portsWith()),
      {
        refusal: { kind: "missing" },
      },
    );
    assert.partialDeepStrictEqual(
      editFileView(blocks, [{ newText: "x", oldText: "- t" }], portsWith()),
      {
        refusal: { count: 2, kind: "ambiguous" },
      },
    );
  });

  it("reads an edit that starts between two blocks over both of them", () => {
    const blocks = storedOf(NOTE);

    const outcome = editFileView(
      blocks,
      [{ newText: "\nLast line, edited.", oldText: "\nLast line." }],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.deepStrictEqual(
      outcome.changes.map((change) => change.kind),
      ["put"],
    );
    assert.strictEqual(
      textOf(applied(blocks, outcome.changes)),
      textOf(blocks).replace("Last line.", "Last line, edited."),
    );
  });

  const PAGE_ONLY = [
    "---",
    "kind: url",
    "url: https://example.com/x",
    "---",
    "",
    ":::article",
    "Page.",
    ":::",
    "",
  ].join("\n");

  const WITH_NOTE = PAGE_ONLY.replace(":::article", "Note.\n\n:::article");

  it("adds the new text of an empty old text after the note, above the page", () => {
    const blocks = storedOf(WITH_NOTE);

    const outcome = editFileView(
      blocks,
      [
        { newText: "My summary.\n\n- a point", oldText: "" },
        { newText: "A point", oldText: "a point" },
      ],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.deepStrictEqual(
      outcome.changes.map((change) => change.kind),
      ["insertAfter", "insertAfter"],
    );
    assert.strictEqual(
      textOf(applied(blocks, outcome.changes)),
      "Note.\n\nMy summary.\n\n- A point\n\n:::article\n\nPage.\n\n:::\n",
    );
  });

  for (const [where, text, read] of [
    ["a page the file holds alone", PAGE_ONLY, "My summary.\n\n:::article\n\nPage.\n\n:::\n"],
    ["a file that holds nothing", "", "My summary.\n"],
  ] as const) {
    it(`writes a note into ${where}`, () => {
      const blocks = storedOf(text);
      const outcome = editFileView(blocks, [{ newText: "My summary.", oldText: "" }], portsWith());

      if (outcome.kind !== "changed") {
        throw new Error(outcome.kind);
      }

      assert.strictEqual(outcome.changes.length, 1);
      assert.partialDeepStrictEqual(outcome.changes, [
        { afterId: null, kind: "insertAfter", section: "note" },
      ]);
      assert.strictEqual(textOf(applied(blocks, outcome.changes)), read);
    });
  }

  it("turns down an old text that reaches the article, and counts one only in the note", () => {
    const blocks = storedOf(WITH_NOTE.replace("Page.", "Page. Note. Note."));

    for (const oldText of ["Page.", ":::article", "Note.\n\n:::article\n\nPage.", "Note. Note."]) {
      assert.deepStrictEqual(
        editFileView(blocks, [{ newText: "x", oldText }], portsWith()),
        { kind: "refused", refusal: { edit: 0, kind: "section" } },
        oldText,
      );
    }

    assert.strictEqual(
      textOf(editedTo(blocks, "Note.", "Note, edited.")),
      "Note, edited.\n\n:::article\n\nPage. Note. Note.\n\n:::\n",
    );
  });

  it("reads again only the group an edit touches, beside a list that holds a block", () => {
    const marked: BodyBlock = {
      block: { children: [{ text: "Underlined.", underline: true }], id: "u", type: "p" },
      section: "note",
    };

    const blocks = [marked, ...storedOf("- one\n\n  ```\n  code\n  ```\n\n- two\n\nLast line.\n")];

    const outcome = editFileView(
      blocks,
      [{ newText: "Last line, edited.", oldText: "Last line." }],
      portsWith(),
    );

    assert.partialDeepStrictEqual(outcome, {
      changes: [{ blockId: blocks.at(-1)?.block.id, kind: "put" }],
    });
    assert.ok(outcome.kind === "changed");
    assert.strictEqual(outcome.changes.length, 1);
  });

  it("applies each edit to the text the ones before it left", () => {
    const blocks = storedOf(NOTE);

    const outcome = editFileView(
      blocks,
      [
        { newText: "Last words.", oldText: "Last line." },
        { newText: "Final words.", oldText: "Last words." },
      ],
      portsWith(),
    );

    if (outcome.kind !== "changed") {
      throw new Error(outcome.kind);
    }

    assert.ok(textOf(applied(blocks, outcome.changes)).includes("Final words."));
  });
});

describe("a footnote, its definition in another block", () => {
  it("reads as its text, the same in an edit of its call's line as in the whole file", () => {
    const blocks = storedOf("One[^a] word.\n\nTwo.\n\n[^a]: secret\n");
    const whole = JSON.stringify([...blocks.values()].map(({ block }) => withoutId(block)));
    const after = editedTo(blocks, "word.", "word!");
    assert.strictEqual(
      JSON.stringify([...after.values()].map(({ block }) => withoutId(block))),
      whole.replace("word.", "word!"),
    );
    assert.strictEqual(textOf(after), "One\\[^a] word!\n\nTwo.\n\n\\[^a]: secret\n");
  });
});

describe("a link or an equation in a table cell", () => {
  for (const [_label, table] of [
    ["a link", "| a | b |\n| - | - |\n| [[Other note]] | word |\n"],
    [
      "an aliased link",
      String.raw`| a | b |
| - | - |
| [[Other note\|shown]] | word |
`,
    ],
    [
      "an embed",
      String.raw`| a | b |
| - | - |
| ![[Other note\|300]] | word |
`,
    ],
  ] as const) {
    it(`keeps ${_label} and its row through an edit of the next cell`, () => {
      const blocks = storedOf(table);
      const before = cellsOf(blocks);
      assert.ok(before.includes(OTHER_ID));
      assert.strictEqual(
        withoutIds(cellsOf(editedTo(blocks, "word", "changed"))),
        withoutIds(before).replace("word", "changed"),
      );
    });
  }

  describe("a person's two lines in a cell", () => {
    const LINES = "| a | b |\n| - | - |\n| one<br/>two | some words here |\n";
    const LINE_CELL = '"children":[{"text":"one"}],"type":"p"},{"children":[{"text":"two"}]';

    it("stay two lines through an edit of the next cell", () => {
      const blocks = storedOf(LINES);
      const after = cellsOf(editedTo(blocks, "words", "changed"));
      assert.ok(after.includes(LINE_CELL));
      assert.ok(!after.includes('"source"'));
    });
  });

  it("keeps the row of a code span a person typed its own backslash and pipe in", () => {
    const table: WorkspaceBlock = {
      children: [
        {
          children: [
            {
              children: [{ children: [{ code: true, text: String.raw`a\|b` }], type: "p" }],
              type: "td",
            },
            { children: [{ children: [{ text: "word" }], type: "p" }], type: "td" },
          ],
          type: "tr",
        },
      ],
      id: "t",
      type: "table",
    };

    const blocks: BodyBlock[] = [{ block: table, section: "note" }];
    const row = cellsOf(editedTo(blocks, "word", "changed"));
    assert.strictEqual(row.match(/"type":"t[dh]"/gu)?.length, 2);
    assert.ok(row.includes('"code":true'));
    assert.ok(row.includes('"text":"changed"'));
  });

  it("keeps an equation's pipes in its cell through an edit of the next cell", () => {
    const blocks = storedOf(String.raw`| a | b |
| - | - |
| $$\|x\| + \Vert y$$ | word |
`);

    const before = cellsOf(blocks);
    assert.ok(before.includes(String.raw`|x| + \\Vert y`));
    assert.strictEqual(
      withoutIds(cellsOf(editedTo(blocks, "word", "changed"))),
      withoutIds(before).replace("word", "changed"),
    );
  });
});

describe("what an edit writes", () => {
  const LINKED_ID = "0195f3a0-5c1e-7000-8000-0000000000a1";

  const NOTE_AND_PAGE: BodyBlock[] = [
    { block: { children: [{ text: "Note." }], id: "n1", type: "p" }, section: "note" },
    {
      block: {
        children: [
          { text: "Page " },
          { children: [{ text: "" }], key: LINKED_ID, type: "mention", value: "Linked" },
          { text: " passage." },
        ],
        id: "a1",
        type: "p",
      },
      section: "article",
    },
  ];

  it("writes no group of the article for an edit it places in the note", () => {
    const { asked, ports } = askingPorts();
    assert.partialDeepStrictEqual(
      editFileView(NOTE_AND_PAGE, [{ newText: "Note, edited.", oldText: "Note." }], ports),
      { kind: "changed" },
    );
    assert.ok(!asked.includes(LINKED_ID));
  });

  it("writes the article only to answer an old text it holds as `section`", () => {
    const { asked, ports } = askingPorts();
    assert.deepStrictEqual(
      editFileView(
        NOTE_AND_PAGE,
        [{ newText: "x", oldText: `[Linked](mention:${LINKED_ID}) passage.` }],
        ports,
      ),
      { kind: "refused", refusal: { edit: 0, kind: "section" } },
    );
    assert.ok(asked.includes(LINKED_ID));
  });
});
