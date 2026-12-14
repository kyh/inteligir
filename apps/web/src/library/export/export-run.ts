import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { saveBlob } from "@repo/ui/lib/save-blob";
import { useSyncExternalStore } from "react";

import { createTransfer, useTransferUnload, workerThread } from "../transfer.ts";
import type { TransferEvents, TransferThread } from "../transfer.ts";
import type { TabSession, TabSessionStore } from "../cloud/library-context.tsx";
import { exportNewsSchema } from "./export-news.ts";
import type { ExportAsk, ExportCounts, ExportNews } from "./export-news.ts";

declare global {
  interface Window {
    showSaveFilePicker?: (options: {
      readonly suggestedName: string;
      readonly types: readonly {
        readonly description: string;
        readonly accept: Readonly<Record<string, readonly string[]>>;
      }[];
    }) => Promise<FileSystemFileHandle>;
  }
}

export type ExportRun =
  | { readonly kind: "idle" }
  | { readonly kind: "listing" }
  | { readonly kind: "writing"; readonly written: number; readonly total: number }
  | { readonly kind: "done"; readonly counts: ExportCounts }
  | { readonly kind: "stopped"; readonly written: number }
  | { readonly kind: "failed"; readonly message: string };

type ExportMove =
  | { readonly kind: "start" }
  | { readonly kind: "heard"; readonly news: Exclude<ExportNews, { kind: "session-ended" }> }
  | { readonly kind: "stop" }
  | { readonly kind: "broke" };

export const EXPORT_BROKE =
  "The export couldn't run in this window. Reload the page and try again.";

const IDLE: ExportRun = { kind: "idle" };

type Running = Extract<ExportRun, { kind: "listing" | "writing" }>;

export const isRunning = (run: ExportRun): run is Running =>
  run.kind === "listing" || run.kind === "writing";

export const exportAfter = (run: ExportRun, move: ExportMove) => {
  if (move.kind === "start") {
    return (isRunning(run) ? run : { kind: "listing" }) satisfies ExportRun;
  }

  if (!isRunning(run)) {
    return run satisfies ExportRun;
  }

  switch (move.kind) {
    case "heard": {
      const { news } = move;

      if (news.kind === "done") {
        return { counts: news.counts, kind: "done" } satisfies ExportRun;
      }

      return news.kind === "failed"
        ? ({ kind: "failed", message: news.message } satisfies ExportRun)
        : news;
    }

    case "stop": {
      return {
        kind: "stopped",
        written: run.kind === "writing" ? run.written : 0,
      } satisfies ExportRun;
    }

    case "broke": {
      return { kind: "failed", message: EXPORT_BROKE } satisfies ExportRun;
    }

    default: {
      throw new Error(`unexpected ${String(move satisfies never)}`);
    }
  }
};

export interface ExportTarget {
  readonly ask: ExportAsk;
  readonly name: string;
}

export type ExportThread = TransferThread<ExportAsk>;

export type ThreadEars = TransferEvents<ExportNews>;

export interface ExportHost {
  readonly spawn: (ears: ThreadEars) => ExportThread;
  readonly choose: () => Promise<ExportTarget | null>;
  readonly deliver: (zip: Blob, name: string) => void;
}

export const createExportStore = ({ choose, deliver, spawn }: ExportHost) => {
  const transfer = createTransfer<ExportRun, ExportAsk, ExportNews>({
    failed: (run) => exportAfter(run, { kind: "broke" }),
    idle: IDLE,
    running: isRunning,
    spawn,
    stopped: (run) => exportAfter(run, { kind: "stop" }),
  });

  let choosing = false;

  return {
    ...transfer,
    start: async (onSessionEnd: (end: SessionEnd) => void) => {
      if (isRunning(transfer.get()) || choosing) {
        return;
      }

      choosing = true;
      let target: ExportTarget | null;

      try {
        target = await choose();
      } finally {
        choosing = false;
      }

      if (target === null) {
        return;
      }

      const { ask, name } = target;
      transfer.start(ask, exportAfter(IDLE, { kind: "start" }), (run, news) => {
        if (news.kind === "session-ended") {
          onSessionEnd(news.end);

          return run;
        }

        if (news.kind === "done" && news.zip !== null) {
          deliver(news.zip, name);
        }

        return exportAfter(run, { kind: "heard", news });
      });
    },
  };
};

export const exportFileName = (now: Date) => {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

  return `Inteligir library ${day}.zip` satisfies string;
};

const chooseTarget = async () => {
  const name = exportFileName(new Date());

  if (window.showSaveFilePicker === undefined) {
    return { ask: { kind: "download" }, name } satisfies ExportTarget | null;
  }

  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: name,
      types: [{ accept: { "application/zip": [".zip"] }, description: "Zip archive" }],
    });

    return { ask: { handle, kind: "file" }, name } satisfies ExportTarget | null;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null satisfies ExportTarget | null;
    }

    return { ask: { kind: "download" }, name } satisfies ExportTarget | null;
  }
};

const spawnWorker = (ears: ThreadEars) => {
  const worker = new Worker(new URL("export-worker.ts", import.meta.url), {
    name: "export",
    type: "module",
  });

  return workerThread(worker, exportNewsSchema, ears);
};

const tabExport = createExportStore({
  choose: chooseTarget,
  deliver: saveBlob,
  spawn: spawnWorker,
});

export const useExportRun = () =>
  useSyncExternalStore(tabExport.subscribe, tabExport.get, tabExport.get) satisfies ExportRun;

export const startExport = tabExport.start;
export const stopExport = tabExport.stop;

export const exportUnloadAsks = (run: ExportRun, session: TabSession) =>
  (session.kind === "live" && isRunning(run)) satisfies boolean;

export const useExportUnloadAsk = (session: TabSessionStore) => {
  useTransferUnload(session, tabExport.get, exportUnloadAsks);
};
