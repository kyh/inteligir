import { formatCount, plural } from "@repo/ui/lib/plural";

import type { ExportRun } from "../export/export-run.ts";

export const exportSentence = (run: Exclude<ExportRun, { kind: "idle" }>) => {
  switch (run.kind) {
    case "listing": {
      return "Reading the workspace…" satisfies string;
    }

    case "writing": {
      return `Wrote ${formatCount(run.written)} of ${formatCount(run.total)}…` satisfies string;
    }

    case "done": {
      const parts = [`Wrote ${plural(run.counts.items, "item")}`];

      if (run.counts.propertiesLeftOut > 0) {
        parts.push(`${plural(run.counts.propertiesLeftOut, "property", "properties")} left out`);
      }

      if (run.counts.filesMissing > 0) {
        parts.push(`${plural(run.counts.filesMissing, "file")} couldn't be read`);
      }

      return `${parts.join(", ")}.` satisfies string;
    }

    case "failed": {
      return run.message satisfies string;
    }

    case "stopped": {
      return `Stopped after writing ${plural(run.written, "item")}, before the zip was finished.` satisfies string;
    }

    default: {
      throw new Error(`unexpected ${String(run satisfies never)}`);
    }
  }
};
