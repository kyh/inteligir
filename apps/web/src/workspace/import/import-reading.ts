import { refusalText } from "@repo/contract/rpc/refusal-text";

import { ImportStoppedError, importProgress } from "./import-writes.ts";
import type { ImportWorkspace, ImportReader } from "./import-writes.ts";
import type { ImportAsk, ImportNews } from "./import-news.ts";
import type { ImportSource } from "./import-sources.ts";
import { readNotes } from "./markdown-import.ts";
import { readRaindropCsv } from "./raindrop-csv.ts";

const IMPORT_INTERRUPTED =
  "The import stopped before it finished. Choose the file again to carry on; what it added stays.";

const READERS: Readonly<Record<ImportSource, ImportReader>> = {
  markdown: readNotes,
  raindrop: readRaindropCsv,
};

export const readImport = async (
  ask: ImportAsk,
  workspace: ImportWorkspace,
  tell: (news: ImportNews) => void,
) => {
  const { counts, progress } = importProgress(tell);
  tell({ kind: "reading" });

  try {
    await READERS[ask.source](ask.file, workspace, progress);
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
