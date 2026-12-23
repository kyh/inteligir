import { webNoteBlocks } from "@repo/editor/headless/codec/file-markdown";

import { newId } from "../cloud/new-id.ts";
import {
  bookmarkFields,
  folderOf,
  highlightBlocks,
  noteRowFields,
  planBookmarks,
} from "./bookmark-plan.ts";
import type { BookmarkParse } from "./bookmark-plan.ts";
import { createBatcher, importFolder, importFileId, ImportStoppedError } from "./import-writes.ts";
import type { ImportReader } from "./import-writes.ts";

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
  const read: ImportReader = async (file, workspace, progress) => {
    const parsed = await parse(file);

    if (!parsed.ok) {
      throw new ImportStoppedError(unreadable[parsed.reason]);
    }

    const now = Date.now();
    const plan = planBookmarks(parsed.rows, now);
    const notes = parsed.notes ?? [];
    progress.counted({ alreadySaved: plan.duplicates });
    progress.planned(parsed.rows.length + notes.length);
    const batcher = createBatcher(workspace, progress);

    for (const row of plan.files) {
      const noted = row.note === "" ? [] : webNoteBlocks(row.note, newBlockId);

      if (noted === null) {
        progress.counted({ unreadable: 1 });
      } else {
        await batcher.add({
          blocks: [...noted, ...highlightBlocks(row.highlights, newBlockId)].map((block) => ({
            block,
            section: "note",
          })),
          cover: row.cover,
          fields: bookmarkFields(row),
          folder: row.folder === null ? null : importFolder(row.folder),
          id: newId(),
          kind: "new",
        });
      }
    }

    for (const note of notes) {
      const noted = note.body.trim() === "" ? [] : webNoteBlocks(note.body, newBlockId);
      const folder = folderOf(note.folder);

      if (noted === null) {
        progress.counted({ unreadable: 1 });
      } else {
        await batcher.add({
          blocks: noted.map((block) => ({ block, section: "note" })),
          cover: null,
          fields: noteRowFields(note, now),
          folder: folder === null ? null : importFolder(folder),
          id: importFileId(NOTE_KEYS, note.key),
          kind: "new",
        });
      }
    }

    await batcher.flush();
  };

  return read;
};
