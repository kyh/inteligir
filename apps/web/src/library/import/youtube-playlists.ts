import Papa from "papaparse";

import { bookmarkRow } from "./bookmark-plan.ts";
import type { BookmarkParse, BookmarkRow } from "./bookmark-plan.ts";
import { bookmarkReader } from "./bookmark-reader.ts";
import { baseName, exportFiles } from "./export-files.ts";
import type { ExportFile } from "./export-files.ts";

type PlaylistsParse = BookmarkParse<"not-playlists">;

const FOLDER = "YouTube";

const VIDEO_ID = /^[\w-]{11}$/u;

const PLAYLIST_FILE = /(?:^|\/)playlists\/(?<name>[^/]+)\.csv$/iu;

const PLAYLIST_LIST = "playlists";

const isPlaylistFile = (path: string) => {
  const name = PLAYLIST_FILE.exec(path)?.groups?.name;

  return name !== undefined && name.toLowerCase() !== PLAYLIST_LIST;
};

export const playlistName = (path: string) =>
  baseName(path)
    .replace(/\.csv$/iu, "")
    .replace(/-videos$/iu, "")
    .trim();

const rowsOf = ({ path, text }: ExportFile) => {
  const records = Papa.parse<string[]>(text, { skipEmptyLines: true }).data;
  const name = playlistName(path);

  return records.flatMap(([id = "", added = ""]) =>
    VIDEO_ID.test(id.trim())
      ? [
          bookmarkRow({
            created: added.trim() === "" ? null : added.trim(),
            folder: name === "" ? [FOLDER] : [FOLDER, name],
            url: `https://www.youtube.com/watch?v=${id.trim()}`,
          }) satisfies BookmarkRow,
        ]
      : [],
  );
};

export const parseYoutubePlaylists = (files: readonly ExportFile[] | null) => {
  const lists = (files ?? []).filter(({ path }) => isPlaylistFile(path) || path.endsWith(".csv"));

  if (lists.length === 0) {
    return { ok: false, reason: "not-playlists" } satisfies PlaylistsParse;
  }

  const rows = lists.flatMap(rowsOf);

  return rows.length === 0
    ? ({ ok: false, reason: "empty" } satisfies PlaylistsParse)
    : ({ ok: true, rows, skipped: 0 } satisfies PlaylistsParse);
};

export const readYoutubePlaylists = bookmarkReader({
  parse: async (file) => parseYoutubePlaylists(await exportFiles(file, isPlaylistFile)),
  unreadable: {
    empty: "This download has no videos in its playlists.",
    "not-playlists":
      "This isn't a YouTube download with playlists in it. At takeout.google.com, choose YouTube and YouTube Music with playlists included, then choose the zip it gives you.",
  },
});
