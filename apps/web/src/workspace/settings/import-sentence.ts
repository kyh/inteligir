import { formatCount } from "@repo/ui/lib/plural";

import type { ImportRun } from "../import/import-run.ts";

export const importSentence = (run: Exclude<ImportRun, { kind: "idle" }>) => {
  switch (run.kind) {
    case "reading": {
      return "Reading the file…";
    }

    case "keeping": {
      return `Uploaded ${formatCount(run.kept)} of ${formatCount(run.total)} files…`;
    }

    case "writing": {
      return `Added ${formatCount(run.counts.added)} of ${formatCount(run.total)}…`;
    }

    case "done": {
      const parts = [`Added ${formatCount(run.counts.added)}`];

      if (run.counts.alreadySaved > 0) {
        parts.push(`${formatCount(run.counts.alreadySaved)} already in the workspace`);
      }

      if (run.counts.unreadable > 0) {
        parts.push(`${formatCount(run.counts.unreadable)} couldn't be read`);
      }

      return `${parts.join(", ")}.`;
    }

    case "failed": {
      return run.message;
    }

    case "stopped": {
      return `Stopped after adding ${formatCount(run.counts.added)}.`;
    }

    default: {
      throw new Error(`unexpected ${String(run satisfies never)}`);
    }
  }
};
