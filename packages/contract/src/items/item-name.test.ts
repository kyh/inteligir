import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { checkNoteName } from "../test-support/note-name.test-utils.ts";
import { itemNameFromTitle, itemNameFromUrl, shownTitle, UNTITLED } from "./item-name.ts";
import { mulberry32, pick } from "../test-support/seeded-random.test-utils.ts";

describe(shownTitle.name, () => {
  for (const [title, shown] of [
    ["", UNTITLED],
    ["Groceries", "Groceries"],
  ] as const) {
    it(`${JSON.stringify(title)} reads as ${JSON.stringify(shown)}`, () => {
      assert.strictEqual(shownTitle(title), shown);
    });
  }
});

describe(itemNameFromTitle.name, () => {
  for (const [title, expected] of [
    ["File over app", "File over app"],
    ["Why: a story | Part 1", "Why - a story - Part 1"],
    ["a/b\\c", "a-b-c"],
    ["[draft] notes", "(draft) notes"],
    ['He said "hi"', "He said 'hi'"],
    ["What? *Really* <yes>", "What Really yes"],
    ["  ...--Title--...  ", "Title"],
    ["Line one\nLine two\t end", "Line one Line two end"],
    ["étude", "étude"],
    ["con", "con (item)"],
    ["CON.tar", "CON (item).tar"],
    ["lpt1", "lpt1 (item)"],
    ["console", "console"],
  ] as const) {
    it(`${JSON.stringify(title)} → ${JSON.stringify(expected)}`, () => {
      assert.strictEqual(itemNameFromTitle(title), expected);
    });
  }

  for (const title of ["", "   ", "...", "\u0001\u0002", "*?<>", "- . -"]) {
    it(`${JSON.stringify(title)} has no name`, () => {
      assert.strictEqual(itemNameFromTitle(title), null);
    });
  }

  it("cuts a long title at a word boundary at or under 120 characters", () => {
    const title = Array.from({ length: 60 }, (_, i) => `word${String(i)}`).join(" ");
    const name = itemNameFromTitle(title) ?? "";
    assert.ok(name.length <= 120);
    assert.strictEqual(title.startsWith(`${name} `), true);
  });

  it("keeps a long unbroken title within the byte budget", () => {
    const name = itemNameFromTitle("漢".repeat(300)) ?? "";
    assert.strictEqual(name, "漢".repeat(80));
    assert.strictEqual(checkNoteName(`${name} 99.md`).ok, true);
  });
});

describe(itemNameFromUrl.name, () => {
  for (const [url, expected] of [
    ["https://stephango.com/file-over-app", "stephango.com - file over app"],
    ["https://www.example.com/", "example.com"],
    ["https://example.com/docs/report_2026.pdf", "example.com - report 2026"],
    ["https://example.com/a%3Fb/", "example.com - ab"],
    ["https://example.com/a/b/?q=1#x", "example.com - b"],
  ] as const) {
    it(`${url} → ${JSON.stringify(expected)}`, () => {
      assert.strictEqual(itemNameFromUrl(url), expected);
    });
  }
});

const NASTY = [
  "a",
  "Z",
  " ",
  "  ",
  "\t",
  "\n",
  ".",
  "-",
  ":",
  "|",
  "/",
  "\\",
  "[",
  "]",
  '"',
  "*",
  "?",
  "<",
  ">",
  "\u0000",
  "\u007F",
  "\u0085",
  "é",
  "é",
  "漢",
  "😀",
  "con",
  "nul",
  "com1",
  ".md",
  "#",
  "%",
];

describe("the seeded property", () => {
  it("every name a title or an address yields is one checkNoteName accepts as written", () => {
    const rand = mulberry32(0x0a_11_7e);

    for (let i = 0; i < 5000; i += 1) {
      const length = Math.floor(rand() * (i % 10 === 0 ? 200 : 12));
      const title = Array.from({ length }, () => pick(rand, NASTY)).join("");

      for (const name of [itemNameFromTitle(title), itemNameFromUrl(`https://h.com/${title}`)]) {
        if (name === null) {
          continue;
        }

        const verdict = checkNoteName(name);
        assert.deepStrictEqual(verdict, { name, ok: true }, JSON.stringify(title));
        assert.ok([...name].length <= 120, JSON.stringify(title));
      }
    }
  });
});
