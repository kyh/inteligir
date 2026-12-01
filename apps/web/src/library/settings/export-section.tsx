import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { Button } from "@repo/ui/components/button";
import { formatCount, plural } from "@repo/ui/lib/plural";

import { usePageLibrary } from "../cloud/library-context.tsx";
import { useOnline } from "../cloud/needs-connection.tsx";
import { startExport, stopExport, useExportRun } from "../export/export-run.ts";
import type { ExportRun } from "../export/export-run.ts";
import { Row, Section } from "./settings-chrome.tsx";

export const exportSentence = (run: Exclude<ExportRun, { kind: "idle" }>) => {
  switch (run.kind) {
    case "listing": {
      return "Reading the library…" satisfies string;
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

const ExportRow = () => {
  const { cloud } = usePageLibrary();
  const online = useOnline();
  const run = useExportRun();
  const running = run.kind === "listing" || run.kind === "writing";

  return (
    <>
      <Row
        label="Export the library"
        description="Every item as a Markdown file, with the files it holds, which Import reads back."
      >
        <Button
          variant="secondary"
          disabled={running || !online}
          onClick={() => {
            void startExport(cloud.onSessionEnd);
          }}
        >
          Export…
        </Button>
      </Row>
      {online && run.kind === "idle" ? null : (
        <div className="flex min-h-9 items-center gap-2 py-2">
          <p className="m-0 text-body text-muted-foreground" data-export-state={run.kind}>
            {run.kind === "idle" ? NEEDS_CONNECTION : exportSentence(run)}
          </p>
          {running ? (
            <Button variant="ghost" onClick={stopExport}>
              Stop
            </Button>
          ) : null}
        </div>
      )}
    </>
  );
};

export const ExportSection = () => (
  <Section id="export" title="Export">
    <ExportRow />
  </Section>
);
