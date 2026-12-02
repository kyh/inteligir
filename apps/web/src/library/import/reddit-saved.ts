import { isWebUrl } from "@repo/contract/items/item-url";
import Papa from "papaparse";

import { bookmarkRow } from "./bookmark-plan.ts";
import type { BookmarkParse, BookmarkRow } from "./bookmark-plan.ts";
import { bookmarkReader } from "./bookmark-reader.ts";
import { baseName, exportFiles } from "./export-files.ts";
import type { ExportFile } from "./export-files.ts";

type SavedParse = BookmarkParse<"not-saved">;

const FOLDER = "Reddit";

const SAVED_FILES: ReadonlySet<string> = new Set(["saved_posts.csv", "saved_comments.csv"]);

const PERMALINK =
  /^\/r\/(?<sub>[\w-]+)\/comments\/(?<post>\w+)(?:\/(?<slug>[^/]*))?(?:\/(?<comment>\w+))?\/?$/u;

const isRedditSaved = (path: string) => SAVED_FILES.has(baseName(path).toLowerCase());

const permalinkOf = (cell: string) => {
  const trimmed = cell.trim();
  const full = trimmed.startsWith("/") ? `https://www.reddit.com${trimmed}` : trimmed;

  return isWebUrl(full) ? full : null;
};

export const redditTitle = (url: string) => {
  const match = PERMALINK.exec(new URL(url).pathname)?.groups;

  if (match?.sub === undefined) {
    return "";
  }

  if (match.comment !== undefined) {
    return `A comment in r/${match.sub}`;
  }

  const slug = (match.slug ?? "").replaceAll("_", " ").trim();

  return slug === "" ? `A post in r/${match.sub}` : `${slug} · r/${match.sub}`;
};

const rowsOf = (text: string) => {
  const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  const fields = (parsed.meta.fields ?? []).map((field) => field.trim().toLowerCase());

  if (!fields.includes("permalink")) {
    return null;
  }

  return parsed.data.flatMap((record) => {
    const cell = Object.entries(record).find(([key]) => key.trim().toLowerCase() === "permalink");
    const url = cell === undefined ? null : permalinkOf(cell[1]);

    return url === null
      ? []
      : [bookmarkRow({ folder: [FOLDER], title: redditTitle(url), url }) satisfies BookmarkRow];
  });
};

export const parseRedditSaved = (files: readonly ExportFile[] | null) => {
  const read = (files ?? []).map(({ text }) => rowsOf(text));

  if (read.every((each) => each === null)) {
    return { ok: false, reason: "not-saved" } satisfies SavedParse;
  }

  const rows = read.flatMap((each) => each ?? []);

  return rows.length === 0
    ? ({ ok: false, reason: "empty" } satisfies SavedParse)
    : ({ ok: true, rows, skipped: 0 } satisfies SavedParse);
};

export const readRedditSaved = bookmarkReader({
  parse: async (file) => parseRedditSaved(await exportFiles(file, isRedditSaved)),
  unreadable: {
    empty: "This download has nothing saved in it.",
    "not-saved":
      "This isn't a Reddit data download. At reddit.com/settings/data-request, ask for your data, then choose the zip it emails you, or its saved_posts.csv.",
  },
});
