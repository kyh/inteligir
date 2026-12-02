import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { Button } from "@repo/ui/components/button";
import { useRef, useState } from "react";

import { useOnline } from "../cloud/needs-connection.tsx";
import { usePageLibrary } from "../cloud/library-context.tsx";
import { startImport, stopImport, useImportRun } from "../import/import-run.ts";
import { importSentence } from "./import-sentence.ts";
import { IMPORT_PICKS, IMPORT_SOURCES } from "../import/import-sources.ts";
import type { ImportSource } from "../import/import-sources.ts";
import { Row, Section } from "./settings-chrome.tsx";

const ImportRow = () => {
  const { cloud } = usePageLibrary();
  const online = useOnline();
  const run = useImportRun();
  const pickerRef = useRef<HTMLInputElement | null>(null);
  const [source, setSource] = useState<ImportSource>("raindrop");
  const running = run.kind === "reading" || run.kind === "landing";

  return (
    <>
      {IMPORT_SOURCES.map((option) => (
        <Row
          key={option}
          label={IMPORT_PICKS[option].title}
          description={IMPORT_PICKS[option].hint}
        >
          <Button
            variant="secondary"
            aria-label={IMPORT_PICKS[option].label}
            disabled={running || !online}
            onClick={() => {
              setSource(option);

              if (pickerRef.current !== null) {
                pickerRef.current.accept = IMPORT_PICKS[option].accept;
                pickerRef.current.click();
              }
            }}
          >
            Import…
          </Button>
        </Row>
      ))}
      <input
        ref={pickerRef}
        type="file"
        hidden
        aria-label="The file to import"
        onChange={(event) => {
          const [file] = event.currentTarget.files ?? [];
          event.currentTarget.value = "";

          if (file !== undefined) {
            startImport({ file, source }, cloud.onSessionEnd);
          }
        }}
      />
      {online && run.kind === "idle" ? null : (
        <div className="flex min-h-9 items-center gap-2 py-2">
          <p className="m-0 text-body text-muted-foreground" data-import-state={run.kind}>
            {run.kind === "idle" ? NEEDS_CONNECTION : importSentence(run)}
          </p>
          {running ? (
            <Button variant="ghost" onClick={stopImport}>
              Stop
            </Button>
          ) : null}
        </div>
      )}
    </>
  );
};

export const ImportSection = () => (
  <Section id="import" title="Import">
    <ImportRow />
  </Section>
);
