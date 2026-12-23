import { formatCount, plural } from "@repo/ui/lib/plural";

import type { ExportRun } from "../export/export-run.ts";

export const exportSentence = (run: Exclude<ExportRun, { kind: "idle" }>) => {
  switch (run.kind) {
    case "listing": {
      return "Reading the workspace…";
    }

    case "writing": {
      return `Wrote ${formatCount(run.written)} of ${formatCount(run.total)}…`;
    }

    case "done": {
      const parts = [`Wrote ${plural(run.counts.files, "file")}`];

      if (run.counts.propertiesLeftOut > 0) {
        parts.push(`${plural(run.counts.propertiesLeftOut, "property", "properties")} left out`);
      }

      if (run.counts.filesMissing > 0) {
        parts.push(`${plural(run.counts.filesMissing, "file")} couldn't be read`);
      }

      return `${parts.join(", ")}.`;
    }

    case "failed": {
      return run.message;
    }

    case "stopped": {
      return `Stopped after writing ${plural(run.written, "file")}, before the zip was finished.`;
    }

    default: {
      throw new Error(`unexpected ${String(run satisfies never)}`);
    }
  }
};
