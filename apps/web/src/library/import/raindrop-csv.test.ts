import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RAINDROP_EXPORT as FIXTURE } from "../test-support/raindrop-export.test-utils.ts";
import { planBookmarks } from "./bookmark-plan.ts";
import { parseRaindropCsv, parseRaindropHighlights } from "./raindrop-csv.ts";

const NOW = Date.UTC(2026, 9, 17, 9, 0, 0);

const rowsOf = (text: string) => {
  const parsed = parseRaindropCsv(text);

  if (!parsed.ok) {
    throw new Error(parsed.reason);
  }

  return parsed.rows;
};

describe(parseRaindropCsv.name, () => {
  it("reads the export's rows and counts those it leaves out", () => {
    const parsed = parseRaindropCsv(FIXTURE);

    if (!parsed.ok) {
      throw new Error(parsed.reason);
    }

    assert.strictEqual(parsed.rows.length, 7);
    assert.strictEqual(parsed.skipped, 3);
    const [first] = parsed.rows;
    assert.partialDeepStrictEqual(first, {
      cover: "https://stephango.com/og.jpg",
      created: "2023-07-01T09:12:30.000Z",
      excerpt:
        "If you want to create digital artifacts that last, they must be files you can control.",
      favorite: true,
      folder: ["Reading"],
      note: "For Tuesday.",
      tags: ["philosophy", "files"],
      title: "File over app",
    });
    assert.partialDeepStrictEqual(parsed.rows.at(-1), {
      note: "A note,\nover two lines.",
      title: 'Commas, "quotes" and\nlines',
    });
  });

  it("reads the header by name, in any order and case, ignoring columns it does not know", () => {
    const rows = rowsOf("Extra,URL,Title,TAGS\nx,https://a.example/,A,one\n");
    assert.strictEqual(rows.length, 1);
    assert.partialDeepStrictEqual(rows, [
      { folder: [], tags: ["one"], title: "A", url: "https://a.example/" },
    ]);
  });

  it("files no row of a per-collection export, which has no folder column", () => {
    const plan = planBookmarks(rowsOf("title,url\nA,https://a.example/\n"), NOW);
    assert.deepStrictEqual(
      plan.items.map((item) => item.folder),
      [null],
    );
  });

  it("refuses a file that is no Raindrop export, saying how", () => {
    assert.deepStrictEqual(parseRaindropCsv('a,"b\n'), { ok: false, reason: "not-csv" });
    assert.deepStrictEqual(parseRaindropCsv("title,link\nA,https://a.example/\n"), {
      ok: false,
      reason: "no-url-column",
    });
    assert.deepStrictEqual(parseRaindropCsv("title,url\n"), { ok: false, reason: "empty" });
    assert.deepStrictEqual(parseRaindropCsv(""), { ok: false, reason: "empty" });
  });

  it("skips a byte-order mark and blank lines, and reads a stray quote as the character it is", () => {
    const rows = rowsOf('\uFEFFurl,title\r\n\r\nhttps://a.example/,Say "hi"\r\n');
    assert.strictEqual(rows.length, 1);
    assert.partialDeepStrictEqual(rows, [{ title: 'Say "hi"', url: "https://a.example/" }]);
  });
});

describe(parseRaindropHighlights.name, () => {
  it("opens a block at each Highlight line and its note at a Note line", () => {
    assert.deepStrictEqual(
      parseRaindropHighlights(
        "Highlight: Files last.\nNote: The point.\n\nhighlight : Apps are ephemeral,\nbut files are not.",
      ),
      [
        { note: "The point.", quote: "Files last." },
        { note: "", quote: "Apps are ephemeral,\nbut files are not." },
      ],
    );
  });

  it("reads a cell with no Highlight line as one quote", () => {
    assert.deepStrictEqual(parseRaindropHighlights("  Use the zest.  "), [
      { note: "", quote: "Use the zest." },
    ]);
    assert.deepStrictEqual(parseRaindropHighlights(""), []);
  });
});
