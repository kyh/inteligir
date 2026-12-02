import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parse } from "yaml";
import { z } from "zod";

import { blankItemFields, importedFields } from "@repo/contract/library/item-makes";
import { importedFieldsSchema } from "@repo/contract/library/library-item";
import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";

import { factsOf, itemFields, readFrontmatter, titleOf, unheldYaml } from "./item-fields.ts";

const NOW = Date.UTC(2026, 10, 16);

const said = (yaml: string) => factsOf(readFrontmatter(yaml));

const fieldsOf = (yaml: string | null, name = "Name") =>
  itemFields(factsOf(readFrontmatter(yaml)), name, NOW);

const aliasesOf = (yaml: string) => said(yaml).fields.aliases;
const tagsOf = (yaml: string) => said(yaml).fields.tags;
const keysSchema = z.record(z.string(), z.json());

const unheldOf = (yaml: string) => {
  const unheld = unheldYaml(readFrontmatter(yaml));

  return unheld === null ? null : keysSchema.parse(parse(unheld));
};

const LINE = ITEM_FIELD_CAPS.line;
const PAST_A_LINE = "a".repeat(LINE + 1);

const LONG_ALIASES = Array.from(
  { length: ITEM_FIELD_CAPS.listEntries },
  (_, index) => `${String(index).padStart(3, "0")}${"a".repeat(LINE - 3)}`,
);

const tenOf = (entry: string) => `[${Array.from({ length: 10 }, () => entry).join(", ")}]`;

const ALIAS_BOMB = [
  `a: &a ${tenOf("x")}`,
  `b: &b ${tenOf("*a")}`,
  `c: &c ${tenOf("*b")}`,
  `d: &d ${tenOf("*c")}`,
].join("\n");

describe("a file's frontmatter, read once", () => {
  for (const yaml of [null, "", "   \n  "]) {
    it(`reads ${JSON.stringify(yaml)} as none`, () => {
      assert.deepStrictEqual(readFrontmatter(yaml), { kind: "none" });
    });
  }

  for (const [_what, yaml] of [
    ["malformed", "a: [1, 2\nb: :\n"],
    ["a key named twice", "a: 1\na: 2\n"],
    ["a list at the root", "- a\n- b\n"],
    ["a line of text", "just a string\n"],
    ["a comment alone", "# nothing\n"],
    ["an alias to an anchor never set", "a: *nope\n"],
    ["more aliases than the parser follows", ALIAS_BOMB],
  ] as const) {
    it(`keeps a block that is no YAML mapping, ${_what}, as written`, () => {
      assert.deepStrictEqual(readFrontmatter(yaml), { kind: "invalid", yaml });
    });
  }

  it("reads a file with no block, or one that is not YAML, as a blank note by its name", () => {
    const blank = { ...blankItemFields(NOW), title: "Name" };
    assert.deepStrictEqual(fieldsOf(null), blank);
    assert.deepStrictEqual(fieldsOf("key: [unclosed\n"), blank);
    assert.deepStrictEqual(fieldsOf("status: active\n"), {
      ...blank,
      properties: { status: "active" },
    });
  });

  it("keeps no block as fields an item refuses", () => {
    for (const yaml of [
      "saved: 1965-01-01\nurl: https://a.com\nfetched: 1969-12-31T23:59:59Z\n",
      `aliases: [${LONG_ALIASES.join(", ")}]\n`,
      `tags: [${PAST_A_LINE}]\n`,
      `${PAST_A_LINE}: value\n`,
      "key: ''\n'': empty\n",
    ]) {
      const fields = importedFields(fieldsOf(yaml));
      assert.strictEqual(importedFieldsSchema.safeParse(fields).error?.issues, undefined);
    }
  });

  it("keeps every key no field names, typed as written", () => {
    const facts = said(
      [
        "published: true",
        "count: 3",
        "due: 2026-07-01",
        "maybe: yes",
        "nested:",
        "  a: 1",
        "people: [Ada, 2]",
        "odd: .nan",
        "empty:",
      ].join("\n"),
    );

    assert.deepStrictEqual(facts.properties, {
      count: 3,
      due: "2026-07-01",
      empty: null,
      maybe: "yes",
      nested: { a: 1 },
      odd: ".nan",
      people: ["Ada", 2],
      published: true,
    });
  });
});

describe("the keys an item's fields are read from", () => {
  it("folds the kind, and leaves one no item is a property", () => {
    assert.strictEqual(said("kind: ' LINK '\n").fields.kind, "link");
    assert.partialDeepStrictEqual(said("kind: bookmark\n"), {
      fields: { kind: "note" },
      properties: { kind: "bookmark" },
    });
    assert.partialDeepStrictEqual(said("kind: 5\n"), {
      fields: { kind: "note" },
      properties: { kind: 5 },
    });
  });

  it("keeps only a web url an item holds, as written, and any kind may carry one", () => {
    assert.partialDeepStrictEqual(said("url: ftp://a.com\n"), {
      fields: { url: null },
      properties: { url: "ftp://a.com" },
    });
    assert.partialDeepStrictEqual(said("url: https://a.com/x?utm_source=y\n"), {
      fields: { kind: "note", url: "https://a.com/x?utm_source=y" },
      properties: {},
    });
    const long = `https://a.com/${"x".repeat(ITEM_FIELD_CAPS.url)}`;
    assert.partialDeepStrictEqual(said(`url: ${long}\n`), {
      fields: { url: null },
      properties: { url: long },
    });
  });

  it("reads authors as the names they show, and a date or a number as written", () => {
    const facts = said(
      [
        "author:",
        "  - '[[Steph Ango]]'",
        "  - '[[people/kai|Kai]]'",
        "published: 2023",
        "site: Example",
        "description: '  A page.  '",
        "lang: en",
      ].join("\n"),
    );

    assert.partialDeepStrictEqual(facts.fields, {
      author: "Steph Ango, Kai",
      description: "A page.",
      lang: "en",
      published: "2023",
      site: "Example",
    });
    assert.deepStrictEqual(facts.properties, {});
    assert.strictEqual(said("author: '[[Ada]]'\n").fields.author, "Ada");
    assert.deepStrictEqual(said("author: [Ada, 2]\n").fields.author, null);
    assert.deepStrictEqual(said("author: [Ada, 2]\n").properties, { author: ["Ada", 2] });
  });

  it("cuts a line to what a field holds, between characters", () => {
    const { site } = said(`site: a${"😀".repeat(ITEM_FIELD_CAPS.line)}\n`).fields;
    assert.strictEqual(site, `a${"😀".repeat((ITEM_FIELD_CAPS.line - 2) / 2)}`);
    assert.strictEqual(
      titleOf(said(""), `  ${"n".repeat(ITEM_FIELD_CAPS.line + 1)}`).length,
      ITEM_FIELD_CAPS.line,
    );
  });

  it("reads the item's own id and instant, and keeps neither as a property", () => {
    assert.partialDeepStrictEqual(said("id: ' abc '\nsaved: 2026-10-17\n"), {
      id: "abc",
      properties: {},
      savedAt: Date.UTC(2026, 9, 17),
    });
    assert.partialDeepStrictEqual(said("id: 42\nsaved: someday\n"), {
      id: null,
      properties: {},
      savedAt: null,
    });
  });

  it("keeps an id or an instant that does not read as YAML, in the file's order", () => {
    assert.deepStrictEqual(unheldOf("saved: someday\nstatus: active\nid: 42\n"), {
      id: 42,
      saved: "someday",
    });
    assert.deepStrictEqual(unheldOf("saved: 1965-01-01\n"), { saved: "1965-01-01" });
    assert.strictEqual(unheldYaml(readFrontmatter("id: abc\nsaved: 2026-10-17\n")), null);
  });

  it("saves an item at the import's instant where `saved:` is before 1970", () => {
    assert.partialDeepStrictEqual(fieldsOf("saved: 1965-01-01\npinned: true\n"), {
      pinnedAt: NOW,
      properties: {},
      savedAt: NOW,
    });
  });

  it("pins by a checkbox alone, as of when the item was saved", () => {
    assert.partialDeepStrictEqual(fieldsOf("pinned: true\nsaved: 2026-10-17\n"), {
      pinnedAt: Date.UTC(2026, 9, 17),
      properties: {},
    });
    assert.strictEqual(fieldsOf("pinned: true\n").pinnedAt, NOW);
    assert.partialDeepStrictEqual(fieldsOf("pinned: false\n"), { pinnedAt: null, properties: {} });
    assert.partialDeepStrictEqual(fieldsOf("pinned: yes\n"), {
      pinnedAt: null,
      properties: { pinned: "yes" },
    });
  });

  it("takes a `title:`, an empty one among them, over the file's name", () => {
    assert.partialDeepStrictEqual(fieldsOf("title: Home\n"), { properties: {}, title: "Home" });
    assert.partialDeepStrictEqual(fieldsOf('title: ""\n'), { properties: {}, title: "" });
    assert.partialDeepStrictEqual(fieldsOf("title: 5\n"), {
      properties: { title: 5 },
      title: "Name",
    });
  });
});

describe("a file's aliases", () => {
  it("reads a list in order, or one bare string", () => {
    assert.deepStrictEqual(aliasesOf("aliases:\n  - Retro\n  - Post-mortem\n"), [
      "Retro",
      "Post-mortem",
    ]);
    assert.deepStrictEqual(aliasesOf("aliases: Retro\n"), ["Retro"]);
    assert.deepStrictEqual(aliasesOf("aliases: 2026-07-15\n"), ["2026-07-15"]);
  });

  it("reads Obsidian's older `alias:` only where no `aliases:` is", () => {
    assert.deepStrictEqual(aliasesOf("alias: Retro\n"), ["Retro"]);
    assert.deepStrictEqual(aliasesOf("aliases: [A]\nalias: B\n"), ["A"]);
    assert.deepStrictEqual(said("aliases: [A]\nalias: B\n").properties, { alias: "B" });
  });

  it("keeps the first of a spelling, and leaves what is no name a property", () => {
    assert.deepStrictEqual(aliasesOf("aliases:\n  - ' Padded '\n  - ''\n  - padded\n  - Other\n"), [
      "Padded",
      "Other",
    ]);
    assert.deepStrictEqual(
      said("aliases:\n  - ' Padded '\n  - ''\n  - padded\n  - Other\n").properties,
      { aliases: [""] },
    );
    assert.deepStrictEqual(aliasesOf("aliases: [1, two]\n"), ["two"]);
    assert.deepStrictEqual(said("aliases: [1, two]\n").properties, { aliases: [1] });
    assert.deepStrictEqual(aliasesOf("aliases: 42\n"), []);
    assert.deepStrictEqual(said("aliases: 42\n").properties, { aliases: 42 });
    assert.deepStrictEqual(aliasesOf("aliases: {a: b}\n"), []);
    assert.deepStrictEqual(said("aliases: {a: b}\n").properties, { aliases: { a: "b" } });
    assert.deepStrictEqual(aliasesOf("aliases:\n"), []);
    assert.deepStrictEqual(said("aliases:\n").properties, {});
  });

  it("takes no more than an item holds, and leaves the rest", () => {
    const names = Array.from(
      { length: ITEM_FIELD_CAPS.listEntries + 1 },
      (_, index) => `a${String(index)}`,
    );

    assert.partialDeepStrictEqual(said(`aliases: [${names.join(", ")}]\n`), {
      fields: { aliases: names.slice(0, ITEM_FIELD_CAPS.listEntries) },
      properties: { aliases: names.slice(ITEM_FIELD_CAPS.listEntries) },
    });
  });

  it("takes no more bytes than a list holds, and keeps the rest", () => {
    const yaml = `aliases: [${LONG_ALIASES.join(", ")}]\n`;
    const { aliases } = said(yaml).fields;
    const fit = Math.floor((ITEM_FIELD_CAPS.listBytes - 1) / (LINE + 3));
    assert.deepStrictEqual(aliases, LONG_ALIASES.slice(0, fit));
    assert.deepStrictEqual(unheldOf(yaml), { aliases: LONG_ALIASES.slice(fit) });
  });
});

describe("a file's tags", () => {
  it("reads a list in order, or one bare string, a leading `#` left off", () => {
    assert.deepStrictEqual(tagsOf("tags:\n  - meta\n  - demo\n"), ["meta", "demo"]);
    assert.deepStrictEqual(tagsOf('tags: ["#alpha", beta, Alpha]\n'), ["alpha", "beta"]);
    assert.deepStrictEqual(tagsOf("tags: single\n"), ["single"]);
    assert.deepStrictEqual(tagsOf("tags: '#hashed'\n"), ["hashed"]);
  });

  it("reads only what an inline `#` could spell, and leaves the rest a property", () => {
    assert.deepStrictEqual(tagsOf("tags: [2026, reading list, ok]\n"), ["ok"]);
    assert.deepStrictEqual(said("tags: [2026, reading list, ok]\n").properties, {
      tags: [2026, "reading list"],
    });
    assert.deepStrictEqual(tagsOf('tags: ["2026", ok]\n'), ["ok"]);
    assert.deepStrictEqual(said('tags: ["2026", ok]\n').properties, { tags: ["2026"] });
    assert.deepStrictEqual(tagsOf("tags: 2026\n"), []);
    assert.deepStrictEqual(said("tags: 2026\n").properties, { tags: 2026 });
  });

  it("leaves a tag past a line a property", () => {
    const tag = "a".repeat(LINE);
    assert.deepStrictEqual(tagsOf(`tags: [${tag}, ${PAST_A_LINE}]\n`), [tag]);
    assert.deepStrictEqual(said(`tags: [${tag}, ${PAST_A_LINE}]\n`).properties, {
      tags: [PAST_A_LINE],
    });
  });
});

describe("the keys no property holds", () => {
  it("keeps a key that is no property's as YAML that reads back to it", () => {
    const yaml = `status: active\n${PAST_A_LINE}: value\n'': empty\n`;
    assert.deepStrictEqual(said(yaml).properties, { status: "active" });
    assert.deepStrictEqual(unheldOf(yaml), { "": "empty", [PAST_A_LINE]: "value" });
  });

  it("keeps a `__proto__` key, which no property holds, as YAML, and a value naming one as written", () => {
    const front = readFrontmatter("__proto__: polluted\nstatus: active\n");
    assert.deepStrictEqual(factsOf(front).properties, { status: "active" });
    assert.strictEqual(unheldYaml(front), "__proto__: polluted");
    assert.deepStrictEqual(said("meta: { __proto__: 1, a: 2 }\n").properties, {
      meta: "{ __proto__: 1, a: 2 }",
    });
  });

  it("keeps the keys past what the properties' bytes hold, in the file's order", () => {
    const big = "x".repeat(ITEM_FIELD_CAPS.propertiesBytes / 2);
    const yaml = `first: ${big}\nsecond: ${big}\nthird: small\n`;
    assert.deepStrictEqual(said(yaml).properties, { first: big, third: "small" });
    assert.deepStrictEqual(unheldOf(yaml), { second: big });
  });

  it("keeps nothing as YAML where every key is held, and a block that is not YAML whole", () => {
    assert.strictEqual(unheldYaml(readFrontmatter(null)), null);
    assert.strictEqual(unheldYaml(readFrontmatter("status: active\n")), null);
    assert.strictEqual(unheldYaml(readFrontmatter("a: [1\n")), "a: [1\n");
  });
});

describe("where a file's page stands", () => {
  for (const [yaml, reading] of [
    ["kind: link\nurl: https://a.com\n", { at: null, state: "pending" }],
    ["url: https://a.com\n", { state: "none" }],
    ["url: https://a.com\nfetched: 2026-05-01\n", { at: Date.UTC(2026, 4, 1), state: "read" }],
    [
      "url: https://a.com\nfetched: 2026-05-01\nfetch-error: Gone\n",
      { at: Date.UTC(2026, 4, 1), error: "Gone", state: "failed" },
    ],
    ["url: https://a.com\nfetch-error: Gone\n", { at: null, error: "Gone", state: "failed" }],
  ] as const) {
    it(`reads ${JSON.stringify(yaml)}`, () => {
      assert.partialDeepStrictEqual(said(yaml), { properties: {}, reading });
    });
  }

  it("keeps what a file with no address says of a reading as properties", () => {
    const yaml = "kind: link\nfetched: 2026-05-01\nfetch-error: Gone\n";
    assert.partialDeepStrictEqual(said(yaml), {
      properties: { "fetch-error": "Gone", fetched: "2026-05-01" },
      reading: { state: "none" },
    });
    assert.deepStrictEqual(fieldsOf(yaml).reading, { state: "none" });
  });

  for (const fetched of ["someday", "1965-01-01"]) {
    it(`keeps a \`fetched: ${fetched}\`, no instant, a property`, () => {
      assert.partialDeepStrictEqual(said(`kind: link\nurl: https://a.com\nfetched: ${fetched}\n`), {
        properties: { fetched },
        reading: { at: null, state: "pending" },
      });
    });
  }
});
