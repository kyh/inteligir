import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deriveBody, deriveItem } from "./derive-item.ts";
import type { BodyBlock } from "./derive-item.ts";
import { ITEM_FIELD_CAPS } from "../items/item-field-caps.ts";
import type { LibraryItemFields } from "./library-item.ts";
import type { LibraryBlock, LibrarySection } from "./library-nodes.ts";
import { noteFixture, paragraph } from "../test-support/library-items.test-utils.ts";

const bodyOf = (blocks: readonly LibraryBlock[], section: LibrarySection = "note") =>
  blocks.map((block) => ({ block, section }));

const derive = (fields: LibraryItemFields, body: readonly BodyBlock[]) => {
  const derived = deriveBody(body);

  return { ...deriveItem(fields, derived.digest), body: derived };
};

const leaf: [{ text: "" }] = [{ text: "" }];

const linked: LibraryBlock = {
  children: [
    { text: "See " },
    { children: leaf, key: "item-2", type: "mention", value: "Other" },
    { text: " and [[Not Yet]], " },
    { children: [{ text: "the site" }], type: "a", url: "https://www.example.com/a?utm_source=x" },
    { text: " #Work/plans marked" },
  ],
  id: "p2",
  type: "p",
};

describe(deriveBody.name, () => {
  it("reads an item link by its item's id and a url by its key, and a `[[…]]` the text it is", () => {
    const derived = derive(noteFixture(), bodyOf([linked]));
    assert.deepStrictEqual(derived.body.links, [
      { targetId: "item-2", targetKey: null },
      { targetId: null, targetKey: "example.com/a" },
    ]);
  });

  it("reads an item link as its title's words", () => {
    const mentioned: LibraryBlock = {
      children: [
        { text: "See " },
        { children: leaf, key: "item-2", type: "mention", value: "Other" },
        { text: " now." },
      ],
      id: "p5",
      type: "p",
    };

    const derived = derive(noteFixture(), bodyOf([mentioned]));
    assert.strictEqual(derived.card.preview, "See Other now.");
    assert.strictEqual(derived.body.text, "See Other now.");
  });

  it("reads a link to an untitled item by its id alone", () => {
    const untitled: LibraryBlock = {
      children: [{ children: leaf, key: "item-2", type: "mention", value: "" }],
      id: "p4",
      type: "p",
    };

    assert.strictEqual(derive(noteFixture(), bodyOf([untitled])).body.links.length, 1);
    assert.partialDeepStrictEqual(derive(noteFixture(), bodyOf([untitled])).body.links, [
      { targetId: "item-2", targetKey: null },
    ]);
  });

  it("reads no word in the line markdown writes an empty paragraph as", () => {
    const derived = derive(
      noteFixture({ title: "" }),
      bodyOf([
        { children: [{ text: "​" }], id: "e", type: "p" },
        { children: [{ text: "Words​ here" }], id: "w", type: "p" },
      ]),
    );

    assert.strictEqual(derived.card.preview, "Words here");
    assert.strictEqual(derived.card.title, "Words here");
    assert.strictEqual(derived.body.text, "\nWords here");
  });

  it("joins the field's tags and the body's chips, each origin once, case folded", () => {
    const derived = derive(
      noteFixture({ tags: ["work/plans", "Read"] }),
      bodyOf([linked, { ...linked, id: "p3" }]),
    );

    assert.deepStrictEqual(derived.tags, [
      { origin: "field", tag: "work/plans" },
      { origin: "field", tag: "Read" },
      { origin: "inline", tag: "Work/plans" },
    ]);
  });

  it("reads a tag from the note's text alone, as the editor draws its chips", () => {
    const literal: LibraryBlock = {
      children: [
        { code: true, text: "#inCode " },
        { children: [{ text: "#inLink" }], type: "a", url: "https://example.com" },
        { text: " #kept and C#notATag" },
      ],
      id: "p4",
      type: "p",
    };

    const fenced: LibraryBlock = {
      children: [{ children: [{ text: "#inFence" }], type: "code_line" }],
      id: "c1",
      type: "code_block",
    };

    assert.deepStrictEqual(derive(noteFixture(), bodyOf([literal, fenced])).tags, [
      { origin: "inline", tag: "kept" },
    ]);
    assert.deepStrictEqual(derive(noteFixture(), bodyOf([literal, fenced], "article")).tags, []);
  });

  it("reads a #tag up to a line long, as a field's tag is held, and a longer one as text", () => {
    const atLine = "t".repeat(ITEM_FIELD_CAPS.line);

    const derived = derive(
      noteFixture(),
      bodyOf([paragraph("p", `#${atLine} and #${atLine}s, not a tag`)]),
    );

    assert.deepStrictEqual(derived.tags, [{ origin: "inline", tag: atLine }]);
  });

  it("reads a body's text, its files and whether it holds a page", () => {
    const image: LibraryBlock = { children: leaf, id: "i", sha: "a".repeat(64), type: "img" };

    const derived = derive(noteFixture(), [
      ...bodyOf([linked]),
      ...bodyOf([image, paragraph("a", "Read.")], "article"),
    ]);

    assert.strictEqual(
      derived.body.text,
      "See Other and [[Not Yet]], the site #Work/plans marked\n\nRead.",
    );
    assert.strictEqual(derived.body.digest.article, true);
    assert.deepStrictEqual(derived.body.digest.files, ["a".repeat(64)]);
    assert.strictEqual(derive(noteFixture(), bodyOf([linked])).body.digest.article, false);
  });

  it("names an untitled item by its first heading, else its first line", () => {
    const heading: LibraryBlock = { children: [{ text: "Plans\nfor May" }], id: "h", type: "h2" };
    assert.strictEqual(
      derive(noteFixture({ title: "  " }), bodyOf([paragraph("p", "body"), heading])).card.title,
      "Plans",
    );
    assert.strictEqual(
      derive(noteFixture({ title: "" }), bodyOf([paragraph("p", "  first\nsecond")])).card.title,
      "first",
    );
    assert.strictEqual(
      derive(noteFixture({ title: "Named" }), bodyOf([heading])).card.title,
      "Named",
    );
  });

  it("names a saved link nobody named by its address, whatever its words say", () => {
    const link = noteFixture({ kind: "link", url: "https://stephango.com/file-over-app" });
    const words = bodyOf([paragraph("p", "First words.")]);
    assert.partialDeepStrictEqual(derive({ ...link, title: "" }, words), {
      card: { title: "stephango.com - file over app" },
      search: { title: "stephango.com - file over app" },
    });
    assert.strictEqual(
      derive({ ...link, title: "File over app" }, words).card.title,
      "File over app",
    );
  });

  it("cards an item: its first paragraph, its outline and its words", () => {
    const blocks = bodyOf([
      { children: [{ text: "Intro" }], id: "h", type: "h1" },
      { children: [{ text: "a list item" }], id: "l", listStyleType: "disc", type: "p" },
      paragraph("p", "The first paragraph."),
    ]);

    assert.deepStrictEqual(derive(noteFixture(), blocks).card, {
      outline: [{ blockId: "h", level: 1, text: "Intro" }],
      preview: "The first paragraph.",
      title: "A note",
      words: 7,
    });
  });

  it("outlines h1 to h3 as the table of contents does, and ranks every heading", () => {
    const blocks = bodyOf([
      { children: [{ text: "Four" }], id: "h4", type: "h4" },
      { children: [{ text: "Two" }], id: "h2", type: "h2" },
      { children: [{ text: "Six" }], id: "h6", type: "h6" },
    ]);

    const derived = derive(noteFixture({ aliases: ["Alt"], title: "" }), blocks);
    assert.deepStrictEqual(derived.card.outline, [{ blockId: "h2", level: 2, text: "Two" }]);
    assert.strictEqual(derived.search.headings, "Four\nTwo\nSix\nAlt");
    assert.strictEqual(derived.card.title, "Four");
  });

  it("keeps a card's outline short however many and long its headings run", () => {
    const long = "w".repeat(450_000);

    const headings: LibraryBlock[] = [
      ...Array.from(
        { length: 5 },
        (_, index) =>
          ({
            children: [{ text: long }],
            id: `long${String(index)}`,
            type: "h1",
          }) satisfies LibraryBlock,
      ),
      ...Array.from(
        { length: 300 },
        (_, index) =>
          ({
            children: [{ text: `Part ${String(index)}` }],
            id: `part${String(index)}`,
            type: "h2",
          }) satisfies LibraryBlock,
      ),
    ];

    const { outline } = derive(noteFixture(), bodyOf(headings)).card;
    assert.ok(outline.length < headings.length);
    assert.deepStrictEqual(
      outline.map((entry) => entry.blockId),
      headings.slice(0, outline.length).map((block) => block.id),
    );
    assert.ok(Math.max(...outline.map((entry) => entry.text.length)) <= 100);
    assert.strictEqual(outline[0]?.text, `${"w".repeat(99)}…`);
  });

  it("reads a table row by cell and a code block by line, and reads nothing from a rich block", () => {
    const blocks = bodyOf([
      {
        children: [
          {
            children: [
              { children: [{ children: [{ text: "a" }], type: "p" }], type: "td" },
              { children: [{ children: [{ text: "b" }], type: "p" }], type: "td" },
            ],
            type: "tr",
          },
        ],
        id: "t",
        type: "table",
      },
      {
        children: [
          { children: [{ text: "one()" }], type: "code_line" },
          { children: [{ text: "two()" }], type: "code_line" },
        ],
        id: "c",
        type: "code_block",
      },
      { children: leaf, id: "x", type: "html_block", value: "<b>hidden</b>" },
    ]);

    assert.strictEqual(derive(noteFixture(), blocks).body.text, "a\tb\none()\ntwo()\n");
  });

  it("ranks a url item's address, site and tags as its meta", () => {
    const derived = derive(
      noteFixture({
        kind: "link",
        site: "Example",
        tags: ["read"],
        url: "https://example.com/post",
      }),
      [],
    );

    assert.strictEqual(derived.search.meta, "example.com post\nExample\nread");
    assert.strictEqual(derived.urlKey, "example.com/post");
  });
});
