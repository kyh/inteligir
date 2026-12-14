import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { useSyncExternalStore } from "react";

import { createTransfer, useTransferUnload, workerThread } from "../transfer.ts";
import type { TransferEvents, TransferThread } from "../transfer.ts";
import type { TabSession, TabSessionStore } from "../cloud/library-context.tsx";
import { importNewsSchema } from "./import-news.ts";
import type { ImportAsk, ImportCounts, ImportNews } from "./import-news.ts";
import type { ImportSource } from "./import-sources.ts";

export type ImportRun =
  | { readonly kind: "idle" }
  | { readonly kind: "reading"; readonly source: ImportSource }
  | {
      readonly kind: "keeping";
      readonly source: ImportSource;
      readonly kept: number;
      readonly total: number;
    }
  | {
      readonly kind: "landing";
      readonly source: ImportSource;
      readonly counts: ImportCounts;
      readonly total: number;
    }
  | { readonly kind: "done"; readonly counts: ImportCounts }
  | { readonly kind: "stopped"; readonly counts: ImportCounts }
  | { readonly kind: "failed"; readonly counts: ImportCounts; readonly message: string };

type ImportMove =
  | { readonly kind: "start"; readonly source: ImportSource }
  | { readonly kind: "heard"; readonly news: Exclude<ImportNews, { kind: "session-ended" }> }
  | { readonly kind: "stop" }
  | { readonly kind: "broke" };

export const IMPORT_BROKE =
  "The import couldn't run in this window. Reload the page and try again.";

const NONE: ImportCounts = { added: 0, alreadySaved: 0, unreadable: 0 };

const IDLE: ImportRun = { kind: "idle" };

type Running = Extract<ImportRun, { kind: "reading" | "keeping" | "landing" }>;

export const isRunning = (run: ImportRun): run is Running =>
  run.kind === "reading" || run.kind === "keeping" || run.kind === "landing";

const countsOf = (run: Running) => (run.kind === "landing" ? run.counts : NONE);

export const importAfter = (run: ImportRun, move: ImportMove) => {
  if (move.kind === "start") {
    return (isRunning(run) ? run : { kind: "reading", source: move.source }) satisfies ImportRun;
  }

  if (!isRunning(run)) {
    return run;
  }

  switch (move.kind) {
    case "heard": {
      const { news } = move;

      return news.kind === "done" || news.kind === "failed"
        ? news
        : { ...news, source: run.source };
    }

    case "stop": {
      return { counts: countsOf(run), kind: "stopped" } satisfies ImportRun;
    }

    case "broke": {
      return { counts: countsOf(run), kind: "failed", message: IMPORT_BROKE } satisfies ImportRun;
    }

    default: {
      throw new Error(`unexpected ${String(move satisfies never)}`);
    }
  }
};

export type ImportThread = TransferThread<ImportAsk>;

export type ThreadEars = TransferEvents<ImportNews>;

export const createImportStore = (spawn: (ears: ThreadEars) => ImportThread) => {
  const transfer = createTransfer<ImportRun, ImportAsk, ImportNews>({
    failed: (run) => importAfter(run, { kind: "broke" }),
    idle: IDLE,
    running: isRunning,
    spawn,
    stopped: (run) => importAfter(run, { kind: "stop" }),
  });

  return {
    ...transfer,
    start: (ask: ImportAsk, onSessionEnd: (end: SessionEnd) => void) => {
      const initial = importAfter(IDLE, { kind: "start", source: ask.source });
      transfer.start(ask, initial, (run, news) => {
        if (news.kind === "session-ended") {
          onSessionEnd(news.end);

          return run;
        }

        return importAfter(run, { kind: "heard", news });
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
