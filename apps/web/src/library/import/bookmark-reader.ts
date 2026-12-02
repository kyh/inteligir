import { webNoteBlocks } from "@repo/editor/headless/codec/item-markdown";

import { newId } from "../cloud/new-id.ts";
import {
  bookmarkFields,
  folderOf,
  highlightBlocks,
  noteRowFields,
  planBookmarks,
} from "./bookmark-plan.ts";
import type { BookmarkParse } from "./bookmark-plan.ts";
import { createBatcher, importFolder, importItemId, ImportStoppedError } from "./import-landing.ts";
import type { ImportReader } from "./import-landing.ts";

interface BookmarkFormat<Reason extends string> {
  readonly parse: (file: Blob) => Promise<BookmarkParse<Reason>>;
  readonly unreadable: Readonly<Record<Reason | "empty", string>>;
}

const newBlockId = () => crypto.randomUUID();

export const fromText =
  <Reason extends string>(parse: (text: string) => BookmarkParse<Reason>) =>
  async (file: Blob) =>
    parse(await file.text());

const NOTE_KEYS = "bookmark-notes";

export const bookmarkReader = <Reason extends string>({
  parse,
  unreadable,
}: BookmarkFormat<Reason>) => {
  const read: ImportReader = async (file, cell, tally, heard) => {
    const parsed = await parse(file);

    if (!parsed.ok) {
      throw new ImportStoppedError(unreadable[parsed.reason]);
    }

    const now = Date.now();
    const plan = planBookmarks(parsed.rows, now);
    const notes = parsed.notes ?? [];
    tally.alreadySaved += plan.duplicates;
    tally.total = parsed.rows.length + notes.length;
    heard();
    const batcher = createBatcher(cell, tally, heard);

    for (const item of plan.items) {
      const noted =
        item.note === "" ? { blocks: [], refused: 0 } : webNoteBlocks(item.note, newBlockId);

      if (noted === null || noted.refused > 0) {
        tally.unreadable += 1;
      } else {
        await batcher.add({
          blocks: [...noted.blocks, ...highlightBlocks(item.highlights, newBlockId)].map(
            (block) => ({ block, section: "note" }),
          ),
          cover: item.cover,
          fields: bookmarkFields(item),
          folder: item.folder === null ? null : importFolder(item.folder),
          id: newId(),
          kind: "new",
        });
      }
    }

    for (const note of notes) {
      const noted =
        note.body.trim() === "" ? { blocks: [], refused: 0 } : webNoteBlocks(note.body, newBlockId);

      const folder = folderOf(note.folder);

      if (noted === null || noted.refused > 0) {
        tally.unreadable += 1;
      } else {
        await batcher.add({
          blocks: noted.blocks.map((block) => ({ block, section: "note" })),
          cover: null,
          fields: noteRowFields(note, now),
          folder: folder === null ? null : importFolder(folder),
          id: importItemId(NOTE_KEYS, note.key),
          kind: "new",
        });
      }
    }

    await batcher.flush();
  };

  return read;
};
