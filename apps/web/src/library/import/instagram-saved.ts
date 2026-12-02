import { isWebUrl } from "@repo/contract/items/item-url";
import { z } from "zod";

import { bookmarkRow } from "./bookmark-plan.ts";
import type { BookmarkParse, BookmarkRow } from "./bookmark-plan.ts";
import { bookmarkReader } from "./bookmark-reader.ts";
import { baseName, exportFiles } from "./export-files.ts";
import type { ExportFile } from "./export-files.ts";

type SavedParse = BookmarkParse<"not-saved" | "html-export">;

const FOLDER = "Instagram";

const SAVED_FILES: ReadonlySet<string> = new Set([
  "saved_posts.json",
  "saved_collections.json",
  "saved_posts.html",
  "saved_collections.html",
]);

const valueSchema = z.object({
  href: z.string().optional(),
  timestamp: z.number().optional(),
  value: z.string().optional(),
});

const entrySchema = z.object({
  string_map_data: z.record(z.string(), valueSchema).optional(),
  title: z.string().optional(),
});

const savedSchema = z.object({
  saved_saved_collections: z.array(entrySchema).optional(),
  saved_saved_media: z.array(entrySchema).optional(),
});

type Entry = z.infer<typeof entrySchema>;

const isSavedFile = (path: string) => SAVED_FILES.has(baseName(path).toLowerCase());

const linkOf = (entry: Entry) =>
  Object.values(entry.string_map_data ?? {}).find(
    (value) => value.href !== undefined && isWebUrl(value.href),
  );

const createdOf = (timestamp: number | undefined) =>
  timestamp === undefined ? null : new Date(timestamp * 1000).toISOString();

const rowOf = (entry: Entry, folder: readonly string[]) => {
  const link = linkOf(entry);

  if (link?.href === undefined) {
    return null;
  }

  const by = entry.title?.trim() ?? "";

  return bookmarkRow({
    created: createdOf(link.timestamp),
    folder: [...folder],
    title: by === "" ? "" : `${by} on Instagram`,
    url: link.href,
  }) satisfies BookmarkRow;
};

const collectionRows = (entries: readonly Entry[]) => {
  const rows: BookmarkRow[] = [];
  let collection: string | null = null;

  for (const entry of entries) {
    const row = rowOf(entry, collection === null ? [FOLDER] : [FOLDER, collection]);

    if (row === null) {
      const name = entry.string_map_data?.Name?.value ?? entry.title ?? "";
      collection = name.trim() === "" ? null : name.trim();
    } else {
      rows.push(row);
    }
  }

  return rows;
};

const parsedOf = (text: string) => {
  try {
    const parsed = savedSchema.safeParse(JSON.parse(text));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

export const parseInstagramSaved = (files: readonly ExportFile[] | null) => {
  const found = files ?? [];

  if (found.length > 0 && found.every(({ path }) => path.toLowerCase().endsWith(".html"))) {
    return { ok: false, reason: "html-export" } satisfies SavedParse;
  }

  const parsed = found.flatMap(({ text }) => parsedOf(text) ?? []);

  if (parsed.length === 0) {
    return { ok: false, reason: "not-saved" } satisfies SavedParse;
  }

  const inCollections = parsed.flatMap((each) =>
    collectionRows(each.saved_saved_collections ?? []),
  );

  const saved = parsed.flatMap((each) =>
    (each.saved_saved_media ?? []).flatMap((entry) => rowOf(entry, [FOLDER]) ?? []),
  );

  const rows = [...inCollections, ...saved];

  return rows.length === 0
    ? ({ ok: false, reason: "empty" } satisfies SavedParse)
    : ({ ok: true, rows, skipped: 0 } satisfies SavedParse);
};

const HOW =
  "In Instagram, open Accounts Center › Your information and permissions › Download your information, choose JSON as the format, then choose the zip it gives you.";

export const readInstagramSaved = bookmarkReader({
  parse: async (file) => parseInstagramSaved(await exportFiles(file, isSavedFile)),
  unreadable: {
    empty: "This download has no saved posts in it.",
    "html-export": `This download is in HTML, which can't be read. ${HOW}`,
    "not-saved": `This isn't an Instagram download with saved posts in it. ${HOW}`,
  },
});
