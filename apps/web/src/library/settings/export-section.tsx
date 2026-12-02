import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { Button } from "@repo/ui/components/button";

import { usePageLibrary } from "../cloud/library-context.tsx";
import { useOnline } from "../cloud/needs-connection.tsx";
import { startExport, stopExport, useExportRun } from "../export/export-run.ts";
import { exportSentence } from "./export-sentence.ts";
import { Row, Section } from "./settings-chrome.tsx";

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
