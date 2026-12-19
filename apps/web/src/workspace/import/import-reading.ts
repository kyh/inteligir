import { refusalText } from "@repo/contract/rpc/refusal-text";

import { ImportStoppedError, importProgress } from "./import-landing.ts";
import type { ImportCell, ImportReader } from "./import-landing.ts";
import type { ImportAsk, ImportNews } from "./import-news.ts";
import type { ImportSource } from "./import-sources.ts";
import { readMarkdownZip } from "./markdown-import.ts";
import { readRaindropCsv } from "./raindrop-csv.ts";

const IMPORT_INTERRUPTED =
  "The import stopped before it finished. Choose the file again to carry on; what it added stays.";

const READERS: Readonly<Record<ImportSource, ImportReader>> = {
  markdown: readMarkdownZip,
  raindrop: readRaindropCsv,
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
