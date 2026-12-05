import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";
import { CONTAINER_KINDS, kindHolds } from "@repo/contract/items/item-kind";
import { BLOCK_MAX_BYTES, LIST_MAX_INDENT } from "@repo/contract/library/library-nodes";
import type { LibraryBlock, LibrarySection } from "@repo/contract/library/library-nodes";

import { headlessEditor, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { ARTICLE_SECTION_KEY } from "@repo/editor/headless/markdown/md-rules";

import { generateDoc } from "../../test-support/markdown-doc-generator.test-utils.ts";
import { pretendLibrary, withoutId } from "../../test-support/codec-ports.test-utils.ts";
import { importItem, webNoteBlocks } from "./item-markdown.ts";
import type { ImportedItem } from "./item-markdown.ts";
import { readBody, readBodyPart } from "./read-body.ts";
import { writeBlocks } from "./write-blocks.ts";

const FIXTURES = fileURLToPath(new URL("../../test-support/fixtures/", import.meta.url));

const fixtures = () =>
  (["corpus", "frontmatter"] as const).flatMap((dir) =>
    readdirSync(`${FIXTURES}${dir}`)
      .toSorted()
      .map((file) => ({
        name: `${dir}/${file}`,
        text: readFileSync(`${FIXTURES}${dir}/${file}`, "utf-8"),
      })),
  );

const library = pretendLibrary();

const imported = (text: string, name = "Fixture") => {
  const read = importItem({ name, text }, library.importPorts());

  if (!read.ok) {
    throw new Error(`the import refused: ${read.reason.kind}`);
  }

  return read.item;
};

const bodyOf = (item: ImportedItem) => {
  const of = (section: LibrarySection) =>
    writeBlocks(
      item.blocks.filter((body) => body.section === section).map((body) => body.block),
      library.writePorts(),
    );

  const article = of("article");

  const body =
    article.length > 0
      ? [...of("note"), { children: article, type: ARTICLE_SECTION_KEY }]
      : of("note");

  return body.length === 0 ? "" : `${serializeNote(headlessEditor(), body).trimEnd()}\n`;
};

const reimported = (item: ImportedItem) => imported(bodyOf(item), item.fields.title);

const content = (item: ImportedItem) => ({
  blocks: item.blocks.map((placed) => ({ ...placed, block: withoutId(placed.block) })),
  fields: item.fields,
  leftOut: item.leftOut,
});

const typedItem = (section: LibrarySection, blocks: readonly LibraryBlock[]) =>
  ({
    blocks: blocks.map((block) => ({ block, section })),
    fields: { ...imported("").fields, title: "Typed" },
    leftOut: 0,
  }) satisfies ImportedItem;

const typedLine = (text: string, id = "typed") =>
  ({
    children: [{ text }],
    id,
    type: "p",
  }) satisfies LibraryBlock;

const typedBody = (text: string) => bodyOf(typedItem("note", [typedLine(text)]));

const types = (item: ImportedItem) => item.blocks.map(({ block }) => block.type);

const stored = (item: ImportedItem) => JSON.stringify(item.blocks);

const SETTLES_ON_FIRST_WRITE = new Set(["corpus/wiki-in-bold.md"]);

describe("a body read from what the codec wrote is the body, ids aside", () => {
  for (const fixture of fixtures()) {
    it(fixture.name, () => {
      const first = imported(fixture.text);
      assert.strictEqual(first.leftOut, 0);
      const settled = SETTLES_ON_FIRST_WRITE.has(fixture.name) ? reimported(first) : first;
      assert.deepStrictEqual(content(reimported(settled)).blocks, content(settled).blocks);
      assert.strictEqual(bodyOf(reimported(first)), bodyOf(first));
    });
  }

  it("settles only the files in its list on their first write", () => {
    const settling = fixtures()
      .filter((fixture) => {
        const first = imported(fixture.text);

        return (
          JSON.stringify(content(reimported(first)).blocks) !==
          JSON.stringify(content(first).blocks)
        );
      })
      .map((fixture) => fixture.name);

    assert.deepStrictEqual(new Set(settling), SETTLES_ON_FIRST_WRITE);
  });

  it("holds over the editor's generated documents", { timeout: 60_000 }, () => {
    for (let seed = 20_261_027; seed < 20_261_027 + 24; seed += 1) {
      const first = imported(generateDoc(seed));
      assert.deepStrictEqual(content(reimported(first)), content(first), `seed ${String(seed)}`);
    }
  });

  it("reads a file saved with CRLF line endings as the same file with LF", () => {
    const lf = "---\ntags: [a]\n---\n\n# Title\n\nOne\ntwo\n\n- item\n";
    assert.deepStrictEqual(content(imported(lf.replaceAll("\n", "\r\n"))), content(imported(lf)));
  });
});

describe("Obsidian's spellings and the dialect's look-alikes, typed as text", () => {
  const LOOK_ALIKES = [
    "area is r ^2",
    "x==1==y",
    "a==b and c==d",
    "==at the start==",
    "50%% and 60%%",
    "%%at the start%%",
    "^abc",
    "%%a ==b== c%%",
    "two lines ^x\nand ==more==",
    "[[Note]] and ![[pic.png]]",
    ":date[2026-08-22]",
    ':formula[2]{source="1+1"}',
    ":::toggle",
    "10:30 and a:b",
  ];

  for (const text of LOOK_ALIKES) {
    it(`keeps ${JSON.stringify(text)}, typed in a note, as the text it is`, () => {
      const typed = typedItem("note", [typedLine("Before.", "before"), typedLine(text)]);
      const back = reimported(typed);
      assert.deepStrictEqual(content(back), content(typed));
      assert.deepStrictEqual(content(reimported(back)), content(typed));
    });
  }

  for (const text of LOOK_ALIKES) {
    it(`keeps ${JSON.stringify(text)}, typed in a page, as the text it is`, () => {
      const typed = typedItem("article", [typedLine("Before.", "before"), typedLine(text)]);
      assert.deepStrictEqual(content(reimported(typed)), content(typed));
    });
  }

  it(
    "keeps whatever typed text strings the spellings' pieces together",
    { timeout: 60_000 },
    () => {
      const pieces = [
        "=",
        "==",
        "%",
        "%%",
        "^",
        " ",
        "a",
        "-",
        "1",
        "i:",
        ":",
        "[",
        "]",
        "\\",
        "==x==",
        "%%c%%",
        " ^r",
        ":date",
        "{",
      ];

      let state = 20_261_106;

      const pick = (bound: number) => {
        state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;

        return Math.floor((state / 4_294_967_296) * bound);
      };

      for (let round = 0; round < 200; round += 1) {
        const text = Array.from({ length: 1 + pick(8) }, () => pieces[pick(pieces.length)] ?? "")
          .join("")
          .trim();

        const typed = typedItem("note", [typedLine(`${text}.`), typedLine(text, "second")]);
        assert.deepStrictEqual(content(reimported(typed)), content(typed), JSON.stringify(text));
      }
    },
  );

  it("keeps them typed anywhere a person writes", () => {
    const typed = typedItem("note", [
      { children: [{ text: "A title ^2" }], id: "heading", type: "h2" },
      {
        children: [{ text: "an item ^2 ==and== %%more%%" }],
        id: "item",
        indent: 1,
        listStyleType: "disc",
        type: "p",
      },
      { children: [{ bold: true, text: "==bold==" }], id: "bold", type: "p" },
      {
        children: [{ children: [{ text: "==quoted== ^2" }], type: "p" }],
        id: "quote",
        type: "blockquote",
      },
    ]);

    assert.deepStrictEqual(content(reimported(typed)), content(typed));
  });

  for (const text of LOOK_ALIKES) {
    const todo = (checked: boolean, id: string) =>
      ({
        checked,
        children: [{ text }],
        id,
        indent: 1,
        listStyleType: "todo",
        type: "p",
      }) satisfies LibraryBlock;

    it(`keeps ${JSON.stringify(text)}, typed first in a to-do, as the text it is`, () => {
      const typed = typedItem("note", [todo(false, "open"), todo(true, "done")]);
      assert.deepStrictEqual(content(reimported(typed)), content(typed));
    });
  }

  it("writes Obsidian's spellings with no escape, since nothing reads them", () => {
    for (const text of ["x==1==y", "50%% and 60%%", "area is r ^2", "^abc", "a == b, 2 ^ 3"]) {
      assert.strictEqual(typedBody(text), `${text}\n`);
    }
  });

  it("reads a highlight, a comment and a ref in a file as the text they spell", () => {
    const first = imported("An ==important== line %%not shown%% here. ^goal\n\n- an item ^item\n");
    assert.deepStrictEqual(types(first), ["p", "p"]);
    assert.ok(stored(first).includes('"text":"An ==important== line %%not shown%% here. ^goal"'));
    assert.ok(stored(first).includes('"text":"an item ^item"'));
    assert.deepStrictEqual(content(reimported(first)), content(first));
  });

  it("takes a backslash in a hand-written file as the person's text", () => {
    const item = imported("\\==kept== and a \\%%comment%% then a \\^ref\n\n\\^own\n");
    assert.deepStrictEqual(
      item.blocks.map(({ block }) => block.children),
      [[{ text: "==kept== and a %%comment%% then a ^ref" }], [{ text: "^own" }]],
    );
  });

  for (const text of [
    ":::toggle\nfirst line\n\\==x== literal\n:::\n",
    ":::toggle\n\\==x== literal\nsecond line\n:::\n",
    ":::toggle\nabc\n:::\nfoo\n\\==x== literal\n",
    "::::tabs\n:::tab[A]\nfirst line\n\\==x== literal\n:::\n::::\n",
    "::::columns\n:::column\nfirst line\n\\==x== literal\n:::\n::::\n",
  ]) {
    it(`takes a backslash on a line beside a \`:::\` line in ${JSON.stringify(text)} as the person's text`, () => {
      const item = imported(text);
      assert.ok(stored(item).includes("==x== literal"));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  it("answers a file nested past what a read holds as too deep", () => {
    for (const depth of [3000, 6000, 12_000]) {
      const text = `${"> ".repeat(depth)}x\n`;
      assert.deepStrictEqual(importItem({ name: "Deep", text }, library.importPorts()), {
        ok: false,
        reason: { kind: "too-deep" },
      });
    }
  });
});

describe("a block a list item opens with", () => {
  const WEB_IMAGE = "![](https://a.b/c.png)";

  for (const [_name, text, blocks] of [
    ["a bullet", `- ${WEB_IMAGE}\n`, ["p", "media_embed"]],
    ["a bullet among others", `- first\n- ${WEB_IMAGE}\n- third\n`, ["p", "p", "media_embed", "p"]],
    ["a numbered item", `1. first\n2. ${WEB_IMAGE}\n`, ["p", "p", "media_embed"]],
    ["a nested item", `- a\n  - ${WEB_IMAGE}\n`, ["p", "p", "media_embed"]],
    ["words either side", `- text ${WEB_IMAGE} more\n`, ["p", "media_embed", "p"]],
    ["an item's next line", `- ${WEB_IMAGE}\n  more\n`, ["p", "media_embed", "p"]],
    ["a to-do", `- [ ] ${WEB_IMAGE}\n`, ["p", "media_embed"]],
    ["a done to-do", `- [x] ${WEB_IMAGE}\n`, ["p", "media_embed"]],
  ] as const) {
    it(`keeps a web image's address in ${_name}, nested under the item's line`, () => {
      const item = imported(text);
      assert.strictEqual(item.leftOut, 0);
      assert.deepStrictEqual(types(item), blocks);
      assert.ok(bodyOf(item).includes(WEB_IMAGE));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  for (const [type, embed] of [
    ["video", "![](https://www.youtube.com/watch?v=dQw4w9WgXcQ)"],
    ["file", "![](https://a.b/c.pdf)"],
  ] as const) {
    it(`keeps a web ${type} in a bullet as the embed it is`, () => {
      const item = imported(`- ${embed}\n`);
      assert.deepStrictEqual(types(item), ["p", type]);
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  for (const [checked, box] of [
    [false, "[ ]"],
    [true, "[x]"],
  ] as const) {
    it(`keeps a to-do's box, checked ${checked}, on the line above what it held`, () => {
      const [line, embed] = imported(`- ${box} ${WEB_IMAGE}\n`).blocks.map(({ block }) => block);
      assert.partialDeepStrictEqual(line, { checked, indent: 1, listStyleType: "todo", type: "p" });
      assert.partialDeepStrictEqual(embed, {
        indent: 2,
        type: "media_embed",
        url: "https://a.b/c.png",
      });
    });
  }

  for (const [_name, text, type] of [
    ["a fence", "- ```\n  kept\n  ```\n", "code_block"],
    ["a chart", '- ```inteligir-chart\n  {"kept":1}\n  ```\n', "chart_block"],
    ["an equation", "- $$\n  kept\n  $$\n", "equation"],
    ["a quote", "- > kept\n", "blockquote"],
    ["a table", "- | kept |\n  | ---- |\n  | also |\n", "table"],
    ["a toggle", "- :::toggle\n  kept\n  :::\n", "toggle"],
    ["tabs", "- ::::tabs\n  :::tab[One]\n  kept\n  :::\n  ::::\n", "tab_group"],
    ["columns", "- ::::columns\n  :::column\n  kept\n  :::\n  ::::\n", "column_group"],
  ] as const) {
    it(`nests ${_name} an item opens with under the item's empty line`, () => {
      const item = imported(text);
      assert.strictEqual(item.leftOut, 0);
      assert.deepStrictEqual(types(item), ["p", type]);
      assert.partialDeepStrictEqual(item.blocks[1]?.block, { indent: 2 });
      assert.ok(stored(item).includes("kept"));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  for (const [_name, listStyleType] of [
    ["bullet", "disc"],
    ["numbered item", "decimal"],
  ] as const) {
    it(`keeps an empty ${_name} above the list nested under it`, () => {
      const number = listStyleType === "decimal" ? { listStart: 1 } : {};

      const typed = typedItem("note", [
        { children: [{ text: "" }], id: "a", indent: 1, listStyleType, type: "p", ...number },
        { children: [{ text: "b" }], id: "b", indent: 2, listStyleType, type: "p", ...number },
      ]);

      assert.deepStrictEqual(content(reimported(typed)), content(typed));
    });
  }

  it("nests a list an item opens with under that item's empty line, its to-dos kept", () => {
    const item = imported("- - [ ] a\n  - [x] b\n- c\n");
    assert.strictEqual(bodyOf(item), "-\n  - [ ] a\n  - [x] b\n- c\n");
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("keeps a heading an item opens with as the item's words", () => {
    const item = imported("- # kept\n");
    assert.deepStrictEqual(types(item), ["p"]);
    assert.strictEqual(bodyOf(item), "- kept\n");
  });

  it("stands a heading or a quote a person made a list item outside the list", () => {
    const typed = typedItem("note", [
      { children: [{ text: "Head" }], id: "h", indent: 1, listStyleType: "disc", type: "h2" },
      {
        children: [{ children: [{ text: "Quote" }], type: "p" }],
        id: "q",
        indent: 1,
        listStyleType: "disc",
        type: "blockquote",
      },
    ]);

    assert.deepStrictEqual(types(reimported(typed)), ["h2", "blockquote"]);
    assert.ok(!stored(reimported(typed)).includes("listStyleType"));
  });
});

describe("a list as deep as an item holds", () => {
  const SPELLINGS = [
    ["a line of openers", (depth: number) => `${"- ".repeat(depth)}x\n`],
    [
      "items nested one in another",
      (depth: number) =>
        `${Array.from({ length: depth }, (_, at) => `${"  ".repeat(at)}- x`).join("\n")}\n`,
    ],
  ] as const;

  for (const [_name, text] of SPELLINGS) {
    it(`lands at the limit and comes back, as ${_name}`, () => {
      const item = imported(text(LIST_MAX_INDENT));
      assert.strictEqual(item.leftOut, 0);
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  for (const [_name, text] of SPELLINGS) {
    it(`is refused one level past it, as ${_name}`, () => {
      assert.deepStrictEqual(
        importItem({ name: "Deep", text: text(LIST_MAX_INDENT + 1) }, library.importPorts()),
        { ok: false, reason: { kind: "too-deep" } },
      );
    });
  }

  it("refuses a block nested under an item at the last level", () => {
    const text = `${"- ".repeat(LIST_MAX_INDENT)}x\n\n${"  ".repeat(LIST_MAX_INDENT)}after\n`;
    assert.deepStrictEqual(importItem({ name: "Deep", text }, library.importPorts()), {
      ok: false,
      reason: { kind: "too-deep" },
    });
  });
});

describe("a reference and its definition", () => {
  const WRITTEN = "[design doc](https://example.com/doc)";

  const BOTH = [
    "Read the [design doc][1] before [the meeting][m] on Friday.",
    "",
    "[1]: https://example.com/doc",
    "[m]: https://example.com/meet",
    "",
  ].join("\n");

  it("reads a reference as the link it names, its words and its address kept", () => {
    const item = imported(BOTH);
    assert.strictEqual(item.leftOut, 0);
    assert.deepStrictEqual(types(item), ["p"]);
    assert.strictEqual(
      bodyOf(item),
      `Read the ${WRITTEN} before [the meeting](https://example.com/meet) on Friday.\n`,
    );
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  for (const [_name, text] of [
    ["a collapsed one", "[design doc][]\n\n[design doc]: https://example.com/doc\n"],
    ["a shortcut", "[design doc]\n\n[design doc]: https://example.com/doc\n"],
    ["one whose label differs in case", "[design doc][DOC]\n\n[doc]: https://example.com/doc\n"],
    [
      "one above which its definition stands",
      "[doc]: https://example.com/doc\n\n[design doc][doc]\n",
    ],
    ["one in a list", "- [design doc][1]\n\n[1]: https://example.com/doc\n"],
    ["one in a quote", "> [design doc][1]\n\n[1]: https://example.com/doc\n"],
    ["one in a heading", "# [design doc][1]\n\n[1]: https://example.com/doc\n"],
    ["one in a table", "| a |\n| - |\n| [design doc][1] |\n\n[1]: https://example.com/doc\n"],
    ["one in a toggle", ":::toggle\n[design doc][1]\n:::\n\n[1]: https://example.com/doc\n"],
    [
      "one in a tab",
      "::::tabs\n:::tab[A]\n[design doc][1]\n:::\n::::\n\n[1]: https://example.com/doc\n",
    ],
    ["one whose definition sits in a quote", "[design doc][1]\n\n> [1]: https://example.com/doc\n"],
  ] as const) {
    it(`reads ${_name}`, () => {
      const item = imported(text);
      assert.strictEqual(item.leftOut, 0);
      assert.ok(bodyOf(item).includes(WRITTEN));
      assert.ok(!bodyOf(item).includes("]: "));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  for (const [_name, written, url, type] of [
    ["an image with words", "![chart][c]", "https://example.com/c.png", "img"],
    ["an image a folder holds", "![chart][c]", "pic.png", "img"],
    ["an image with no words", "![][c]", "https://example.com/c.png", "media_embed"],
    ["a video with no words", "![][c]", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "video"],
  ] as const) {
    it(`reads ${_name} as a markdown image of that address reads`, () => {
      const item = imported(`${written}\n\n[c]: ${url}\n`);
      assert.strictEqual(item.leftOut, 0);
      assert.deepStrictEqual(types(item), [type]);
      const alt = written.startsWith("![]") ? "" : "chart";
      assert.deepStrictEqual(content(item), content(imported(`![${alt}](${url})\n`)));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  it("drops a link's title and a definition's, which no item holds", () => {
    const item = imported(
      '[a](https://example.com "Kept") and [b][l]\n\n[l]: https://example.com/l "Link title"\n',
    );

    assert.strictEqual(bodyOf(item), "[a](https://example.com) and [b](https://example.com/l)\n");
  });

  it("keeps the words of a reference to no address, the source of an image of one, and its line", () => {
    const item = imported("[words][b] and\n\n![seen][b]\n\n[b]: <>\n");
    assert.strictEqual(item.leftOut, 0);
    assert.ok(!stored(item).includes('"type":"a"'));
    assert.ok(stored(item).includes('"text":"words and"'));
    assert.ok(stored(item).includes('"text":"![seen]()"'));
    assert.ok(stored(item).includes('"text":"[b]: <>"'));
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("reads a reference in a page by a definition in the note", () => {
    const item = imported(
      "Note.\n\n[p]: https://example.com/p\n\n:::article\n[page words][p]\n:::\n",
    );

    assert.ok(stored(item).includes('"url":"https://example.com/p"'));
    assert.ok(!bodyOf(item).includes("]: "));
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  for (const [_name, text] of [
    ["nothing used", "Body.\n\n[orphan]: https://example.com\n"],
    ["nothing used, with a title", 'Body.\n\n[orphan]: https://example.com "Kept"\n'],
    ["alone in a file", "[orphan]: https://example.com\n"],
    ["in a list", "- a\n\n  [orphan]: https://example.com\n"],
    ["opening a list item", "- [orphan]: https://example.com\n"],
    ["in a quote", "> a\n>\n> [orphan]: https://example.com\n"],
    ["opening a toggle", ":::toggle\n\n[orphan]: https://example.com\n:::\n"],
    ["opening a tab", "::::tabs\n:::tab[A]\n\n[orphan]: https://example.com\n:::\n::::\n"],
    ["opening a column", "::::columns\n:::column\n\n[orphan]: https://example.com\n:::\n::::\n"],
  ] as const) {
    it(`reads a definition ${_name} as the text it spells`, () => {
      const item = imported(text);
      assert.strictEqual(item.leftOut, 0);
      assert.ok(
        stored(item).includes('{"text":"[orphan]: "},{"children":[{"text":"https://example.com"}]'),
      );
      assert.ok(bodyOf(item).includes(String.raw`\[orphan]: <https://example.com>`));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  it("keeps a container a definition opens a container", () => {
    const item = imported(":::toggle\n\n[orphan]: https://example.com\n\nBody.\n:::\n");
    assert.deepStrictEqual(types(item), ["toggle"]);
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("uses the first definition of a label and reads the next as its text", () => {
    const item = imported("[a][b]\n\n[b]: https://example.com/one\n[b]: https://example.com/two\n");
    assert.strictEqual(
      bodyOf(item),
      "[a](https://example.com/one)\n\n\\[b]: <https://example.com/two>\n",
    );
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("keeps text a person typed that spells a reference or a definition as text", () => {
    const typed = typedItem("note", [
      typedLine("[b] and [a][b] are words", "words"),
      typedLine("[x]: /a/path", "line"),
    ]);

    assert.deepStrictEqual(content(reimported(typed)), content(typed));
  });
});

describe("a pill's display in a file", () => {
  it("is what its source gives among the file's pills, whatever its label said", () => {
    const item = imported(
      [
        'Each :formula[1]{name="price" source="5"}, in all :formula[99]{source="price*qty"}.',
        "",
        ":::article",
        'Sold :formula[]{name="qty" source="3"} and :formula[soon]{source="when"}.',
        ":::",
        "",
      ].join("\n"),
    );

    assert.ok(
      bodyOf(item).includes(
        'Each :formula[5]{name="price" source="5"}, in all :formula[15]{source="price*qty"}.',
      ),
    );
    assert.ok(
      bodyOf(item).includes(
        'Sold :formula[3]{name="qty" source="3"} and :formula[when]{source="when"}.',
      ),
    );
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });
});

describe("an equation's fence line", () => {
  it("leads the expression, since an equation has nowhere else to hold it", () => {
    const item = imported("$$ E = mc^2\n+ x\n$$\n");
    assert.strictEqual(item.leftOut, 0);
    assert.deepStrictEqual(types(item), ["equation"]);
    assert.strictEqual(bodyOf(item), "$$\nE = mc^2\n+ x\n$$\n");
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("is the whole expression of a fence with nothing under it", () => {
    const item = imported("$$ E = mc^2\n$$\n");
    assert.strictEqual(bodyOf(item), "$$\nE = mc^2\n$$\n");
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });
});

describe("a footnote", () => {
  it("lands as its words: the call where it stood, the definition a paragraph of its own", () => {
    const item = imported("A claim[^a] here.\n\n[^a]: the source\n");
    assert.strictEqual(item.leftOut, 0);
    assert.deepStrictEqual(types(item), ["p", "p"]);
    assert.strictEqual(bodyOf(item), "A claim\\[^a] here.\n\n\\[^a]: the source\n");
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  for (const [_name, text] of [
    ["a heading", "# one[^1]\n\n[^1]: note\n"],
    ["a list item", "- item one[^1]\n- item two\n\n[^1]: note\n"],
    ["a quote", "> one[^1]\n> two\n\n[^1]: note\n"],
    ["an alert", "> [!NOTE]\n> one[^1]\n\n[^1]: note\n"],
    ["a table", "| a      | b   |\n| ------ | --- |\n| one[^1] | two |\n\n[^1]: note\n"],
    ["a tab", "::::tabs\n:::tab[A]\none[^1]\n:::\n::::\n\n[^1]: note\n"],
  ] as const) {
    it(`keeps the words around one in ${_name}`, () => {
      const item = imported(text);
      assert.strictEqual(item.leftOut, 0);
      const body = bodyOf(item);
      assert.ok(body.includes(String.raw`one\[^1]`));
      assert.ok(body.includes(String.raw`\[^1]: note`));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  it("keeps a container the definition stands in whole", () => {
    const item = imported(":::toggle\nBody[^a].\n\n[^a]: the source\n:::\n");
    assert.deepStrictEqual(types(item), ["toggle"]);
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("keeps text a person typed that spells a call as that text", () => {
    const item = typedItem("note", [typedLine("A typed [^a] here.")]);
    assert.strictEqual(bodyOf(item).trimEnd(), String.raw`A typed \[^a] here.`);
    assert.deepStrictEqual(content(reimported(item)).blocks, content(item).blocks);
  });
});

const tabsLabelled = (label: string) =>
  ({
    children: [
      { children: [{ children: [{ text: "one" }], type: "p" }], label: "First", type: "tab_panel" },
      { children: [{ children: [{ text: "two" }], type: "p" }], label, type: "tab_panel" },
    ],
    id: "tabs",
    type: "tab_group",
  }) satisfies LibraryBlock;

describe("a tab's label", () => {
  for (const label of [
    "Plain words",
    "Draft 2",
    "@2026-08-22",
    "{{1+1}}",
    "**x**",
    "[[Note]]",
    "`x`",
    "<b>",
    "a\\",
    "a ] b",
    ":date[2026-08-22]",
    "https://example.com",
    "me@example.com",
    "",
  ]) {
    it(`writes ${JSON.stringify(label)} and reads it back as the label it is`, () => {
      const typed = typedItem("note", [tabsLabelled(label)]);
      assert.deepStrictEqual(content(reimported(typed)), content(typed));
      assert.deepStrictEqual(content(reimported(reimported(typed))), content(typed));
    });
  }

  it("reads a hand-written label's words, its marks aside", () => {
    const item = imported("::::tabs\n:::tab[*Draft* `2`]\none\n:::\n::::\n");
    assert.partialDeepStrictEqual(item.blocks[0]?.block, {
      children: [{ label: "Draft 2", type: "tab_panel" }],
    });
    assert.strictEqual(item.blocks[0]?.block.children.length, 1);
  });
});

describe("one file's `title:`", () => {
  for (const [line, title] of [
    ['title: ""', ""],
    ['title: "   "', ""],
    ["title: Home", "Home"],
  ] as const) {
    it(`reads ${line} as the item's title and leaves no property`, () => {
      const { fields } = imported(`---\n${line}\n---\nGroceries\n`);
      assert.partialDeepStrictEqual(fields, { properties: {}, title });
    });
  }

  it("gives way to the file's name where it holds no text, and stays a property", () => {
    const { fields } = imported("---\ntitle:\n---\nGroceries\n");
    assert.partialDeepStrictEqual(fields, { properties: { title: null }, title: "Fixture" });
  });
});

describe("one file as its item", () => {
  it("reads the frontmatter into fields, and every other key as a typed property", () => {
    const item = imported(
      [
        "---",
        "id: 0195f3a0-5c1e-7000-8000-0000000000f1",
        "kind: link",
        "url: https://example.com/post",
        "site: Example",
        "saved: 2026-05-01T10:00:00Z",
        "tags: [reading, work/q3]",
        "pinned: true",
        "rating: 4",
        "done: false",
        "people: [Ada, Lin]",
        "---",
        "",
        "Body.",
        "",
      ].join("\n"),
    );

    assert.partialDeepStrictEqual(item.fields, {
      kind: "link",
      pinnedAt: Date.parse("2026-05-01T10:00:00Z"),
      properties: { done: false, people: ["Ada", "Lin"], rating: 4 },
      reading: { at: null, state: "pending" },
      savedAt: Date.parse("2026-05-01T10:00:00Z"),
      site: "Example",
      tags: ["reading", "work/q3"],
      title: "Fixture",
      url: "https://example.com/post",
    });
    assert.deepStrictEqual(item.fields.properties.people, ["Ada", "Lin"]);
    assert.deepStrictEqual(item.fields.tags, ["reading", "work/q3"]);
    assert.partialDeepStrictEqual(imported("---\nkind: book\n---\n\nBody.\n").fields, {
      kind: "note",
      properties: { kind: "book" },
    });
  });

  for (const [_name, front] of [
    ["a folder", "kind: folder"],
    ["a list", "kind: list"],
    ["a link, with no address", "kind: link"],
    ["a pdf, with no file", "kind: pdf\nurl: https://example.com/a.pdf"],
    ["a video, with neither an address nor a file", "kind: video"],
  ] as const) {
    it(`reads a file that says it is ${_name} as a note, its words kept`, () => {
      const item = imported(`---\n${front}\n---\n\nWords.\n`);
      assert.strictEqual(item.fields.kind, "note");
      assert.strictEqual(kindHolds(item.fields), true);
      assert.deepStrictEqual(
        item.blocks.map(({ block }) => withoutId(block)),
        [{ children: [{ text: "Words." }], type: "p" }],
      );
    });
  }

  it("keeps a container's name a property, since no file is one", () => {
    for (const kind of CONTAINER_KINDS) {
      assert.deepStrictEqual(imported(`---\nkind: ${kind}\n---\n`).fields.properties, { kind });
    }
  });

  it("keeps what a field's key holds that the field cannot read", () => {
    const item = imported(
      [
        "---",
        "tags: [work, reading list, 2026]",
        "aliases: 3",
        "pinned: yes",
        "fetched: someday",
        "kind: 3",
        "---",
        "",
        "Body.",
        "",
      ].join("\n"),
    );

    assert.partialDeepStrictEqual(item.fields, {
      aliases: [],
      pinnedAt: null,
      properties: {
        aliases: 3,
        fetched: "someday",
        kind: 3,
        pinned: "yes",
        tags: ["reading list", 2026],
      },
      reading: { state: "none" },
      tags: ["work"],
    });
    assert.deepStrictEqual(item.fields.aliases, []);
    assert.deepStrictEqual(item.fields.properties.tags, ["reading list", 2026]);
    assert.deepStrictEqual(item.fields.tags, ["work"]);
  });

  it("keeps a block that is not YAML as the note's first code block", () => {
    const item = imported("---\nkey: [unclosed\n---\n\nBody.\n");
    assert.strictEqual(item.fields.kind, "note");
    assert.deepStrictEqual(types(item), ["code_block", "p"]);
    assert.ok(JSON.stringify(item.blocks[0]?.block).includes("key: [unclosed"));
  });

  it("keeps the keys no property holds as the note's first code block", () => {
    const key = "k".repeat(ITEM_FIELD_CAPS.line + 1);
    const item = imported(`---\nstatus: active\n${key}: value\n---\n\nBody.\n`);
    assert.deepStrictEqual(item.fields.properties, { status: "active" });
    assert.deepStrictEqual(types(item), ["code_block", "p"]);
    assert.ok(JSON.stringify(item.blocks[0]?.block).includes(`${key}: value`));
  });

  it(
    "cuts a block past the cap into blocks of its own type, its text kept whole",
    { timeout: 30_000 },
    () => {
      const line = "A long line of a pasted log, written again and again.";

      const lines = Array.from(
        { length: Math.ceil((BLOCK_MAX_BYTES * 1.5) / line.length) },
        () => line,
      );

      const item = imported(`\`\`\`\n${lines.join("\n")}\n\`\`\`\n`);
      assert.strictEqual(item.leftOut, 0);
      assert.ok(item.blocks.length > 1);
      assert.deepStrictEqual(new Set(types(item)), new Set(["code_block"]));

      const text = item.blocks
        .flatMap(({ block }) => block.children)
        .map((child) => /"text":"(?<text>[^"]*)"/u.exec(JSON.stringify(child))?.groups?.text ?? "")
        .filter((piece) => piece !== "");

      assert.deepStrictEqual(text, lines);
    },
  );

  it("cuts one long run of text between characters, never inside a surrogate pair", () => {
    const run = `x${"😀".repeat(140_000)}`;
    const item = imported(`${run}\n`);
    assert.ok(item.blocks.length > 1);

    const pieces = item.blocks
      .flatMap(({ block }) => block.children)
      .flatMap((child) => ("text" in child ? [child.text] : []));

    assert.strictEqual(pieces.join(""), run);
    assert.deepStrictEqual(
      pieces.filter((piece) => /\p{Cs}/u.test(piece)),
      [],
    );
  });

  for (const cell of [
    String.raw`[[Other\|shown]]`,
    String.raw`![[Other\|300]]`,
    "[[Other]]",
    "**[[Other]]**",
  ]) {
    it(`reads ${cell} in a cell as a link to the page, its alias and marks gone`, () => {
      const item = imported(`| a | b |\n| - | - |\n| ${cell} | word |\n`);
      assert.strictEqual(item.leftOut, 0);
      assert.ok(stored(item).includes('"type":"mention","value":"Other"'));
      assert.ok(bodyOf(item).includes("| [Other](mention:"));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  for (const [cell, written] of [
    [String.raw`$$\|x\|$$`, String.raw`$$\|x\|$$`],
    [String.raw`$$a\\\|b$$`, String.raw`$$a\\\|b$$`],
    [String.raw`*$$\|x\|$$*`, String.raw`$$\|x\|$$`],
  ] as const) {
    it(`reads ${cell} in a cell by the table's spelling, and writes it so`, () => {
      const item = imported(`| a | b |\n| - | - |\n| ${cell} | word |\n`);
      assert.strictEqual(item.leftOut, 0);
      assert.ok(bodyOf(item).includes(`| ${written} |`));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  for (const [_name, cell] of [
    ["between words", "see ![icon](https://x.cd/p.png) here"],
    ["after words", "see ![icon](https://x.cd/p.png)"],
    ["before words", "![icon](https://x.cd/p.png) here"],
    ["beside another", "![one](https://x.cd/1.png)![two](https://x.cd/2.png)"],
    ["a word from another", "![one](https://x.cd/1.png) and ![two](https://x.cd/2.png)"],
    ["held by a mark", "see **![icon](https://x.cd/p.png)** here"],
    ["beside the writer's own break", "see<br/>![icon](https://x.cd/p.png)<br/>here"],
    ["that is a file's embed", "see ![[shot.png]] here"],
    ["that is two files' embeds", "![[one.png]] and ![[two.png]]"],
  ] as const) {
    it(`stands an image ${_name} alone in its cell, and its bytes hold still`, () => {
      const item = imported(`| a |\n| - |\n| ${cell} |\n`);
      assert.strictEqual(item.leftOut, 0);
      const again = reimported(item);
      assert.deepStrictEqual(content(again), content(item));
      assert.strictEqual(bodyOf(reimported(again)), bodyOf(item));
    });
  }

  const IMAGE = "![i](https://a.b/c.png)";

  for (const [_name, cell, lines, written] of [
    ["after the image", `${IMAGE} <br/> y`, [" y"], `${IMAGE}<br/> y`],
    ["before the image", `y <br/> ${IMAGE}`, ["y "], `y <br/>${IMAGE}`],
    ["on both sides", `x <br/> ${IMAGE} <br/> y`, ["x ", " y"], `x <br/>${IMAGE}<br/> y`],
    ["between two images", `${IMAGE} ${IMAGE}`, [], `${IMAGE}<br/>${IMAGE}`],
  ] as const) {
    it(`reads the space ${_name} as the edge the image has`, () => {
      const item = imported(`| a |\n| - |\n| ${cell} |\n`);
      assert.deepStrictEqual(
        [...stored(item).matchAll(/"text":"(?<text>[^"]*)"\}\],"type":"p"/gu)].map(
          ([, text]) => text,
        ),
        ["a", ...lines],
      );
      assert.ok(bodyOf(item).includes(`| ${written} |`));
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  it("keeps a blank line a person left between an image and a caption", () => {
    const cell = `${IMAGE}<br/> <br/>y`;
    const item = imported(`| a |\n| - |\n| ${cell} |\n`);
    assert.ok(bodyOf(item).includes(`| ${cell} |`));
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  for (const [cell, lines] of [
    ["one<br/>two", ["one", "two"]],
    ["one<br>two", ["one", "two"]],
    ["**one<br/>two**", ["one", "two"]],
    ["one<br/><br/>two", ["one", "", "two"]],
    ["<br/>one<br/>", ["", "one", ""]],
    ["<br/>", ["", ""]],
  ] as const) {
    it(`reads the breaks in \`${cell}\` as the cell's lines`, () => {
      const item = imported(`| a |\n| - |\n| ${cell} |\n`);
      assert.strictEqual(item.leftOut, 0);
      assert.deepStrictEqual(
        [...stored(item).matchAll(/"text":"(?<text>[^"]*)"/gu)].map(([, text]) => text),
        ["a", ...lines],
      );
      assert.deepStrictEqual(content(reimported(item)), content(item));
    });
  }

  it("reads an escaped tag in a cell as the text it spells", () => {
    const item = imported(String.raw`| a |
| - |
| one\<br/>two |
`);

    assert.ok(stored(item).includes('"text":"one<br/>two"'));
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("writes a code span's own backslash before a pipe so the row stands", () => {
    const item = typedItem("note", [
      {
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
      },
    ]);

    assert.ok(bodyOf(item).includes(String.raw`| ${"`"}a\\\|b${"`"} | word |`));
    const again = reimported(item);
    assert.strictEqual(stored(again).match(/"type":"t[dh]"/gu)?.length, 2);
    assert.strictEqual(bodyOf(again), bodyOf(reimported(again)));
  });

  it("writes TeX's own double bar in a cell so it stays one", () => {
    const item = typedItem("note", [
      {
        children: [
          {
            children: [
              {
                children: [
                  {
                    children: [
                      { text: "" },
                      {
                        children: [{ text: "" }],
                        texExpression: String.raw`\|x\|`,
                        type: "inline_equation",
                      },
                      { text: "" },
                    ],
                    type: "p",
                  },
                ],
                type: "td",
              },
            ],
            type: "tr",
          },
        ],
        id: "t",
        type: "table",
      },
    ]);

    assert.ok(bodyOf(item).includes(String.raw`$$\Vert x\Vert $$`));
    assert.ok(stored(reimported(item)).includes(String.raw`\\Vert x\\Vert `));
  });

  it("keeps the words of a link and the source of an image that name no address", () => {
    const item = imported(
      "Before [words]() after.\n\n- ![seen]()\n- [listed]()\n\n> [quoted](<>)\n\n| a |\n| - |\n| [cell]() |\n",
    );

    assert.strictEqual(item.leftOut, 0);

    for (const kept of ["Before words after.", "![seen]()", "listed", "quoted", "cell"]) {
      assert.ok(stored(item).includes(kept));
    }

    assert.ok(!stored(item).includes('"type":"a"'));
    assert.deepStrictEqual(content(reimported(item)), content(item));
  });

  it("counts what it left out: a block no item can hold", () => {
    const fence = `\`\`\`inteligir-html\n${"x".repeat(BLOCK_MAX_BYTES)}\n\`\`\`\n`;
    const item = imported(`Kept.\n\n${fence}`);
    assert.strictEqual(item.leftOut, 1);
    assert.ok(stored(item).includes("Kept."));
  });

  it("refuses the same text whole at every door but a file's", () => {
    const fence = `\`\`\`inteligir-html\n${"x".repeat(BLOCK_MAX_BYTES)}\n\`\`\`\n`;
    const ports = { links: { image: () => null, item: () => null }, newBlockId: () => "b" };

    assert.deepStrictEqual(readBody(`Kept.\n\n${fence}`, ports), {
      ok: false,
      reason: { kind: "unstorable" },
    });
    assert.deepStrictEqual(readBodyPart(fence, ports), {
      ok: false,
      reason: { kind: "unstorable" },
    });
    assert.strictEqual(
      webNoteBlocks(`Kept.\n\n${fence}`, () => "b"),
      null,
    );
    assert.deepStrictEqual(webNoteBlocks("Kept.\n", () => "b")?.map(withoutId), [
      { children: [{ text: "Kept." }], type: "p" },
    ]);
  });
});
