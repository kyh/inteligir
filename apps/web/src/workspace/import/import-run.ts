import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { useSyncExternalStore } from "react";

import { createTransfer, useTransferUnload, workerThread } from "../transfer.ts";
import type { TransferEvents, TransferThread } from "../transfer.ts";
import type { TabSession, TabSessionStore } from "../cloud/workspace-context.tsx";
import { importNewsSchema } from "./import-news.ts";
import type { ImportAsk, ImportCounts, ImportNews } from "./import-news.ts";
import type { ImportSource } from "./import-sources.ts";

type Progress = Extract<ImportNews, { kind: "reading" | "keeping" | "writing" }>;

export type ImportRun =
  | { readonly kind: "idle" }
  | (Progress & { readonly source: ImportSource })
  | Extract<ImportNews, { kind: "done" | "failed" }>
  | { readonly kind: "stopped"; readonly counts: ImportCounts };

export const IMPORT_BROKE =
  "The import couldn't run in this window. Reload the page and try again.";

const NONE: ImportCounts = { added: 0, alreadySaved: 0, unreadable: 0 };

export const isRunning = (run: ImportRun) =>
  run.kind === "reading" || run.kind === "keeping" || run.kind === "writing";

const countsOf = (run: ImportRun) => (run.kind === "writing" ? run.counts : NONE);

export type ImportThread = TransferThread<ImportAsk>;

export type ThreadEars = TransferEvents<ImportNews>;

export const createImportStore = (spawn: (ears: ThreadEars) => ImportThread) => {
  const transfer = createTransfer<ImportRun, ImportAsk, ImportNews>({
    failed: (run) => ({ kind: "failed", counts: countsOf(run), message: IMPORT_BROKE }),
    idle: { kind: "idle" },
    running: isRunning,
    spawn,
    stopped: (run) => ({ kind: "stopped", counts: countsOf(run) }),
  });

  return {
    ...transfer,
    start: (ask: ImportAsk, onSessionEnd: (end: SessionEnd) => void) => {
      const { source } = ask;
      transfer.start(ask, { kind: "reading", source }, (run, news) => {
        if (news.kind === "session-ended") {
          onSessionEnd(news.end);

          return run;
        }

        return news.kind === "done" || news.kind === "failed" ? news : { ...news, source };
      });
    },
  };
};

const spawnWorker = (ears: ThreadEars) => {
  const worker = new Worker(new URL("import-worker.ts", import.meta.url), {
    name: "import",
    type: "module",
  });

  return workerThread(worker, importNewsSchema, ears);
};

const tabImport = createImportStore(spawnWorker);

export const useImportRun = () =>
  useSyncExternalStore(tabImport.subscribe, tabImport.get, tabImport.get);

export const startImport = tabImport.start;
export const stopImport = tabImport.stop;

export const importUnloadAsks = (run: ImportRun, session: TabSession) =>
  session.kind === "live" && isRunning(run);

export const useImportUnloadAsk = (session: TabSessionStore) => {
  useTransferUnload(session, tabImport.get, importUnloadAsks);
};
