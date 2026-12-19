import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importedFieldsSchema } from "@repo/contract/workspace/workspace-file";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import { RAINDROP_EXPORT as FIXTURE } from "../test-support/raindrop-export.test-utils.ts";
import { bookmarkFields, highlightBlocks, planBookmarks } from "./bookmark-plan.ts";
import { parseRaindropCsv } from "./raindrop-csv.ts";

const NOW = Date.UTC(2026, 9, 17, 9, 0, 0);

const rowsOf = (text: string) => {
  const parsed = parseRaindropCsv(text);

  if (!parsed.ok) {
    throw new Error(parsed.reason);
  }

  return parsed.rows;
};

describe(planBookmarks.name, () => {
  const plan = planBookmarks(rowsOf(FIXTURE), NOW);
  const byUrl = new Map(plan.files.map((file) => [file.url, file]));

  it("folds rows of one url key into the first, uniting tags and highlights", () => {
    assert.strictEqual(plan.duplicates, 1);
    const file = byUrl.get("https://stephango.com/file-over-app");
    assert.partialDeepStrictEqual(file, {
      cover: "https://stephango.com/og.jpg",
      description:
        "If you want to create digital artifacts that last, they must be files you can control.",
      folder: "Reading",
      pinned: true,
      savedMs: Date.UTC(2023, 6, 1, 9, 12, 30),
      tags: ["philosophy", "files", "ideas", "2024", "c++"],
      title: "File over app",
    });
    assert.strictEqual(file?.note, "For Tuesday.");
    assert.deepStrictEqual(file?.highlights, [
      { note: "The point.", quote: "Files last." },
      { note: "", quote: "Apps are ephemeral,\nbut files are not." },
      { note: "", quote: "A third one." },
    ]);
  });

  it("keeps the highlights of a bookmark with no note of its own", () => {
    assert.partialDeepStrictEqual(byUrl.get("https://cooking.example.com/pasta-al-limone"), {
      highlights: [{ note: "", quote: "Use the zest." }],
      note: "",
    });
    assert.partialDeepStrictEqual(byUrl.get("https://example.com/deep"), {
      highlights: [],
      note: "",
    });
  });

  it("nests folders, and files an empty folder and Raindrop's Unsorted in none", () => {
    assert.strictEqual(
      byUrl.get("https://cooking.example.com/pasta-al-limone")?.folder,
      "Cooking/Weeknight",
    );
    assert.strictEqual(byUrl.get("https://example.com/deep")?.folder, "Reading/Long reads/2024");
    assert.strictEqual(byUrl.get("https://example.com/untitled")?.folder, null);
    assert.strictEqual(byUrl.get("https://example.com/unsorted")?.folder, null);
  });

  it("keeps a folder's name as Raindrop spelled it", () => {
    const rows = rowsOf('url,folder\nhttps://a.example/,"R&D: Notes/What next? [Aux]"\n');
    const [file] = planBookmarks(rows, NOW).files;
    assert.strictEqual(file?.folder, "R&D: Notes/What next? [Aux]");
  });

  it("reads created as ISO 8601 or unix seconds, and anything else as the import's moment", () => {
    assert.strictEqual(
      byUrl.get("https://cooking.example.com/pasta-al-limone")?.savedMs,
      Date.UTC(2023, 9, 1, 8, 0, 0),
    );
    const deep = byUrl.get("https://example.com/deep");
    assert.strictEqual(deep?.savedMs, NOW);
  });

  for (const created of ["99999999999999999", "0000-01-01T00:00:00Z", "1969-12-31T23:59:59Z"]) {
    it(`reads a created of ${created}, no instant the workspace holds, as the import's moment`, () => {
      const [row] = rowsOf(FIXTURE);

      if (row === undefined) {
        throw new Error("the fixture holds no row");
      }

      const { files } = planBookmarks([{ ...row, created }], NOW);
      assert.deepStrictEqual(
        files.map((file) => file.savedMs),
        [NOW],
      );
    });
  }

  it("leaves a cover past what a url holds to the page's own", () => {
    const [row] = rowsOf(FIXTURE);

    if (row === undefined) {
      throw new Error("the fixture holds no row");
    }

    const held = `https://example.com/${"c".repeat(FILE_FIELD_CAPS.url - "https://example.com/".length)}`;
    const [fits] = planBookmarks([{ ...row, cover: held }], NOW).files;
    const [past] = planBookmarks([{ ...row, cover: `${held}c` }], NOW).files;
    assert.strictEqual(fits?.cover, held);
    assert.strictEqual(past?.cover, null);
  });

  it("keeps only a web cover, and leaves an untitled row's title to its landing", () => {
    assert.strictEqual(byUrl.get("https://example.com/deep")?.cover, null);
    assert.strictEqual(byUrl.get("https://example.com/untitled")?.title, null);
    assert.deepStrictEqual(byUrl.get("https://cooking.example.com/pasta-al-limone")?.tags, [
      "recipes",
      "Quick Meals",
    ]);
  });
});

const fieldsOf = (csv: string) => planBookmarks(rowsOf(csv), NOW).files.map(bookmarkFields);

describe(bookmarkFields.name, () => {
  it("makes a bookmark an unread link, pinned as of when it was saved", () => {
    const [fields] = fieldsOf(
      "title,excerpt,url,tags,created,favorite\nA post,An excerpt.,https://example.com/a-post,ideas,2023-07-01T09:12:30Z,true\n",
    );

    assert.strictEqual(importedFieldsSchema.safeParse(fields).error?.issues, undefined);
    assert.partialDeepStrictEqual(fields, {
      description: "An excerpt.",
      kind: "link",
      pinnedAt: Date.UTC(2023, 6, 1, 9, 12, 30),
      reading: { at: null, state: "pending" },
      properties: { Tags: ["ideas"] },
      savedAt: Date.UTC(2023, 6, 1, 9, 12, 30),
      title: "A post",
      url: "https://example.com/a-post",
    });
  });

  it("leaves an untitled bookmark for its page to name, and cuts a title to a line", () => {
    const [untitled, long] = fieldsOf(
      `title,url\n,https://example.com/untitled\n${"t".repeat(FILE_FIELD_CAPS.line + 1)},https://example.com/long\n`,
    );

    assert.partialDeepStrictEqual(untitled, { pinnedAt: null, title: "" });
    assert.strictEqual(long?.title.length, FILE_FIELD_CAPS.line);
  });
});

const counter = () => {
  let next = 0;

  return () => {
    next += 1;

    return `b${String(next)}`;
  };
};

describe(highlightBlocks.name, () => {
  it("quotes each passage, its own note the paragraphs under it", () => {
    assert.deepStrictEqual(
      highlightBlocks(
        [
          { note: "The point.", quote: "Files last." },
          {
            note: "One thought.\n \nAnother.",
            quote: "Apps are ephemeral,\nbut files are not.\n\nA second paragraph.",
          },
        ],
        counter(),
      ),
      [
        {
          children: [{ children: [{ text: "Files last." }], type: "p" }],
          id: "b1",
          type: "blockquote",
        },
        { children: [{ text: "The point." }], id: "b2", type: "p" },
        {
          children: [
            { children: [{ text: "Apps are ephemeral,\nbut files are not." }], type: "p" },
            { children: [{ text: "A second paragraph." }], type: "p" },
          ],
          id: "b3",
          type: "blockquote",
        },
        { children: [{ text: "One thought." }], id: "b4", type: "p" },
        { children: [{ text: "Another." }], id: "b5", type: "p" },
      ],
    );
  });

  it("keeps a highlight's words the text they are, never markdown", () => {
    const [file] = planBookmarks(
      rowsOf(
        'url,highlights\nhttps://a.example/,"Highlight: *not* [a](link) :date[2026-01-02] [[Beta]] @2026-08-22\nNote: # a note"\n',
      ),
      NOW,
    ).files;

    assert.deepStrictEqual(highlightBlocks(file?.highlights ?? [], counter()), [
      {
        children: [
          {
            children: [{ text: "*not* [a](link) :date[2026-01-02] [[Beta]] @2026-08-22" }],
            type: "p",
          },
        ],
        id: "b1",
        type: "blockquote",
      },
      { children: [{ text: "# a note" }], id: "b2", type: "p" },
    ]);
  });

  it("quotes nothing for a passage with no words", () => {
    assert.deepStrictEqual(highlightBlocks([{ note: "Still mine.", quote: " \n\n " }], counter()), [
      { children: [{ text: "Still mine." }], id: "b1", type: "p" },
    ]);
  });
});
