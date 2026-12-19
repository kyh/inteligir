import { cleanUrl, isWebUrl, urlKey } from "@repo/contract/files/file-url";
import { importedFields, noteFields, stubFields } from "@repo/contract/workspace/file-makes";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { parseFileTime } from "@repo/editor/headless/files/file-time";

import { TAGS_PROPERTY } from "./import-layout.ts";

export interface BookmarkHighlight {
  readonly note: string;
  readonly quote: string;
}

export interface BookmarkRow {
  url: string;
  title: string;
  note: string;
  excerpt: string;
  folder: string[];
  tags: string[];
  created: string | null;
  cover: string | null;
  highlights: BookmarkHighlight[];
  favorite: boolean;
}

export interface NoteRow {
  readonly key: string;
  readonly title: string;
  readonly body: string;
  readonly tags: readonly string[];
  readonly created: string | null;
  readonly folder: readonly string[];
}

export type BookmarkParse<Reason extends string> =
  | { ok: true; rows: BookmarkRow[]; skipped: number; notes?: readonly NoteRow[] }
  | { ok: false; reason: Reason | "empty" };

export interface PlannedBookmark {
  readonly cover: string | null;
  readonly description: string | null;
  readonly folder: string | null;
  readonly highlights: BookmarkHighlight[];
  readonly note: string;
  readonly pinned: boolean;
  readonly savedMs: number;
  readonly tags: string[];
  readonly title: string | null;
  readonly url: string;
}

interface ImportPlan {
  files: PlannedBookmark[];
  duplicates: number;
}

const DESCRIPTION_MAX = 1000;
const MS_PER_SECOND = 1000;
const DATE_MAX_MS = 8.64e15;

const sameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const addTags = (into: string[], raw: readonly string[]) => {
  for (const each of raw) {
    const name = each.trim().replace(/^#+/u, "").trim().slice(0, FILE_FIELD_CAPS.line);

    if (name !== "" && !into.some((held) => sameTag(held, name))) {
      into.push(name);
    }
  }

  return into;
};

const tagProperties = (tags: readonly string[]) => {
  const properties: WorkspaceFileFields["properties"] =
    tags.length === 0 ? {} : { [TAGS_PROPERTY]: [...tags] };

  return properties;
};

export const folderOf = (segments: readonly string[]) =>
  segments.length === 0 || (segments.length === 1 && segments[0]?.toLowerCase() === "unsorted")
    ? null
    : segments.join("/");

const readCreated = (created: string) =>
  /^\d+(?:\.\d+)?$/u.test(created)
    ? Math.trunc(Number(created) * MS_PER_SECOND)
    : parseFileTime(created);

const savedMsOf = (created: string | null, now: number) => {
  const read = created === null ? null : readCreated(created);

  return read !== null && Number.isInteger(read) && read >= 0 && read <= DATE_MAX_MS ? read : now;
};

const oneLine = (text: string) => {
  const line = text.replaceAll(/\s+/gu, " ").trim().slice(0, DESCRIPTION_MAX).trim();

  return line === "" ? null : line;
};

const paragraphs = (text: string) =>
  text
    .split(/\n[\t ]*\n/u)
    .map((part) => part.trim())
    .filter((part) => part !== "");

const paragraph = (text: string) => ({ children: [{ text }], type: "p" as const });

export const highlightBlocks = (
  highlights: readonly BookmarkHighlight[],
  newBlockId: () => string,
) =>
  highlights.flatMap((highlight) => {
    const quoted = paragraphs(highlight.quote).map(paragraph);

    return [
      ...(quoted.length === 0
        ? []
        : [{ children: quoted, id: newBlockId(), type: "blockquote" as const }]),
      ...paragraphs(highlight.note).map((text) => ({ ...paragraph(text), id: newBlockId() })),
    ] satisfies WorkspaceBlock[];
  });

export const planBookmarks = (rows: readonly BookmarkRow[], now: number) => {
  const byKey = new Map<string, PlannedBookmark>();
  let duplicates = 0;

  for (const row of rows) {
    const key = urlKey(row.url);
    const url = cleanUrl(row.url);

    if (key === null || url === null) {
      continue;
    }

    const tags = addTags([], row.tags);

    const earlier = byKey.get(key);

    if (earlier !== undefined) {
      duplicates += 1;

      addTags(earlier.tags, tags);

      for (const highlight of row.highlights) {
        if (!earlier.highlights.some((held) => held.quote === highlight.quote)) {
          earlier.highlights.push(highlight);
        }
      }

      continue;
    }

    byKey.set(key, {
      cover:
        row.cover !== null && row.cover.length <= FILE_FIELD_CAPS.url && isWebUrl(row.cover)
          ? row.cover
          : null,
      description: oneLine(row.excerpt),
      folder: folderOf(row.folder),
      highlights: [...row.highlights],
      note: row.note.trim(),
      pinned: row.favorite,
      savedMs: savedMsOf(row.created, now),
      tags,
      title: row.title.trim() === "" ? null : row.title.trim(),
      url,
    });
  }

  return { duplicates, files: [...byKey.values()] } satisfies ImportPlan;
};

export const noteRowFields = (note: NoteRow, now: number) =>
  importedFields({
    ...noteFields({
      parentId: null,
      savedAt: savedMsOf(note.created, now),
      title: note.title.trim().slice(0, FILE_FIELD_CAPS.line),
    }),
    properties: tagProperties(addTags([], note.tags)),
  });

export const bookmarkFields = (file: PlannedBookmark) =>
  importedFields({
    ...stubFields({
      parentId: null,
      savedAt: file.savedMs,
      title: file.title?.slice(0, FILE_FIELD_CAPS.line),
      url: file.url,
    }),
    description: file.description,
    pinnedAt: file.pinned ? file.savedMs : null,
    properties: tagProperties(file.tags),
  });
