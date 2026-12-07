import { refusalText } from "@repo/contract/rpc/refusal-text";

import { readBookmarksHtml } from "./browser-bookmarks.ts";
import { ImportStoppedError, importProgress } from "./import-landing.ts";
import type { ImportCell, ImportReader } from "./import-landing.ts";
import type { ImportAsk, ImportNews } from "./import-news.ts";
import type { ImportSource } from "./import-sources.ts";
import { readInstagramSaved } from "./instagram-saved.ts";
import { readMarkdownZip } from "./markdown-import.ts";
import { readMymindCards } from "./mymind-cards.ts";
import { readRaindropCsv } from "./raindrop-csv.ts";
import { readRedditSaved } from "./reddit-saved.ts";
import { readXLikes } from "./x-likes.ts";
import { readYoutubePlaylists } from "./youtube-playlists.ts";

const IMPORT_INTERRUPTED =
  "The import stopped before it finished. Choose the file again to carry on; what it added stays.";

const READERS: Readonly<Record<ImportSource, ImportReader>> = {
  bookmarks: readBookmarksHtml,
  instagram: readInstagramSaved,
  markdown: readMarkdownZip,
  mymind: readMymindCards,
  raindrop: readRaindropCsv,
  reddit: readRedditSaved,
  "x-likes": readXLikes,
  youtube: readYoutubePlaylists,
};

export const readImport = async (
  ask: ImportAsk,
  cell: ImportCell,
  tell: (news: ImportNews) => void,
) => {
  const { counts, progress } = importProgress(tell);
  tell({ kind: "reading" });

  try {
    await READERS[ask.source](ask.file, cell, progress);
    tell({ counts: counts(), kind: "done" });
  } catch (error) {
    tell({
      counts: counts(),
      kind: "failed",
      message:
        error instanceof ImportStoppedError
          ? error.message
          : refusalText(error, IMPORT_INTERRUPTED),
    });
  }
};
