import { isWebUrl } from "@repo/contract/items/item-url";
import Papa from "papaparse";

import { bookmarkRow } from "./bookmark-plan.ts";
import type { BookmarkParse, BookmarkRow, NoteRow } from "./bookmark-plan.ts";
import { bookmarkReader } from "./bookmark-reader.ts";
import { baseName, exportFiles } from "./export-files.ts";
import type { ExportFile } from "./export-files.ts";

type CardsParse = BookmarkParse<"not-cards">;

const COLUMNS = ["id", "type", "title", "url", "content", "note", "tags", "created"] as const;

type Column = (typeof COLUMNS)[number];

const CARDS_FILE = "cards.csv";

const isCardsFile = (path: string) => baseName(path).toLowerCase() === CARDS_FILE;

const tagsOf = (cell: string) =>
  cell
    .split(/[,\n]/u)
    .map((tag) => tag.trim().replace(/^#/u, ""))
    .filter((tag) => tag !== "");

const bodyOf = (...parts: readonly string[]) =>
  parts
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .join("\n\n");

interface Read {
  readonly rows: BookmarkRow[];
  readonly notes: NoteRow[];
  skipped: number;
}

const readCards = (text: string) => {
  const records = Papa.parse<string[]>(text, { skipEmptyLines: true }).data;
  const [header, ...data] = records;
  const indexes = new Map<Column, number>();

  for (const [index, name] of (header ?? []).entries()) {
    const column = COLUMNS.find((known) => known === name.trim().toLowerCase());

    if (column !== undefined && !indexes.has(column)) {
      indexes.set(column, index);
    }
  }

  if (!indexes.has("url") || !indexes.has("title")) {
    return null;
  }

  const read: Read = { notes: [], rows: [], skipped: 0 };

  for (const record of data) {
    const cell = (column: Column) => {
      const index = indexes.get(column);

      return index === undefined ? "" : (record[index] ?? "");
    };

    const url = cell("url").trim();
    const created = cell("created").trim() === "" ? null : cell("created").trim();
    const tags = tagsOf(cell("tags"));

    if (isWebUrl(url)) {
      read.rows.push(
        bookmarkRow({
          created,
          excerpt: cell("content"),
          note: cell("note"),
          tags,
          title: cell("title"),
          url,
        }),
      );
    } else if (bodyOf(cell("content"), cell("note")) === "") {
      read.skipped += 1;
    } else {
      read.notes.push({
        body: bodyOf(cell("content"), cell("note")),
        created,
        folder: [],
        key: `mymind:${cell("id").trim() === "" ? bodyOf(cell("title"), cell("content")) : cell("id").trim()}`,
        tags,
        title: cell("title"),
      });
    }
  }

  return read;
};

export const parseMymindCards = (files: readonly ExportFile[] | null) => {
  const read = (files ?? []).map(({ text }) => readCards(text));

  if (read.every((each) => each === null)) {
    return { ok: false, reason: "not-cards" } satisfies CardsParse;
  }

  const rows = read.flatMap((each) => each?.rows ?? []);
  const notes = read.flatMap((each) => each?.notes ?? []);
  const skipped = read.reduce((sum, each) => sum + (each?.skipped ?? 0), 0);

  return rows.length + notes.length === 0
    ? ({ ok: false, reason: "empty" } satisfies CardsParse)
    : ({ notes, ok: true, rows, skipped } satisfies CardsParse);
};

export const readMymindCards = bookmarkReader({
  parse: async (file) => parseMymindCards(await exportFiles(file, isCardsFile)),
  unreadable: {
    empty: "This export has no cards in it.",
    "not-cards":
      "This isn't a mymind export. In mymind, open Settings and choose Export, then choose the zip it saves, or its cards.csv.",
  },
});
