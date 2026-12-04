import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { useEffect, useSyncExternalStore } from "react";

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

const afterNews = (run: Running, news: Extract<ImportMove, { kind: "heard" }>["news"]) => {
  switch (news.kind) {
    case "reading": {
      return { kind: "reading", source: run.source } satisfies ImportRun;
    }

    case "keeping": {
      return {
        kept: news.kept,
        kind: "keeping",
        source: run.source,
        total: news.total,
      } satisfies ImportRun;
    }

    case "landing": {
      return {
        counts: news.counts,
        kind: "landing",
        source: run.source,
        total: news.total,
      } satisfies ImportRun;
    }

    case "done": {
      return { counts: news.counts, kind: "done" } satisfies ImportRun;
    }

    case "failed": {
      return { counts: news.counts, kind: "failed", message: news.message } satisfies ImportRun;
    }

    default: {
      throw new Error(`unexpected ${String(news satisfies never)}`);
    }
  }
};

export const importAfter = (run: ImportRun, move: ImportMove) => {
  if (move.kind === "start") {
    return (isRunning(run) ? run : { kind: "reading", source: move.source }) satisfies ImportRun;
  }

  if (!isRunning(run)) {
    return run;
  }

  switch (move.kind) {
    case "heard": {
      return afterNews(run, move.news);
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

export interface ImportThread {
  readonly send: (ask: ImportAsk) => void;
  readonly close: () => void;
}

export interface ThreadEars {
  readonly heard: (news: ImportNews) => void;
  readonly broke: () => void;
}

export const createImportStore = (spawn: (ears: ThreadEars) => ImportThread) => {
  const listeners = new Set<() => void>();
  let run: ImportRun = IDLE;
  let thread: ImportThread | null = null;

  const move = (next: ImportMove) => {
    const after = importAfter(run, next);

    if (after === run) {
      return;
    }

    run = after;

    if (!isRunning(run)) {
      thread?.close();
      thread = null;
    }

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    get: () => run,
    start: (ask: ImportAsk, onSessionEnd: (end: SessionEnd) => void) => {
      if (isRunning(run)) {
        return;
      }

      move({ kind: "start", source: ask.source });

      const started = spawn({
        broke: () => {
          move({ kind: "broke" });
        },
        heard: (news) => {
          if (news.kind === "session-ended") {
            onSessionEnd(news.end);
          } else {
            move({ kind: "heard", news });
          }
        },
      });

      thread = started;
      started.send(ask);
    },
    stop: () => {
      move({ kind: "stop" });
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return (() => {
        listeners.delete(listener);
      }) satisfies () => void;
    },
  };
};

const spawnWorker = (ears: ThreadEars) => {
  const worker = new Worker(new URL("import-worker.ts", import.meta.url), {
    name: "import",
    type: "module",
  });

  worker.addEventListener("message", (event) => {
    const news = importNewsSchema.safeParse(event.data);

    if (news.success) {
      ears.heard(news.data);
    } else {
      ears.broke();
    }
  });
  worker.addEventListener("error", () => {
    ears.broke();
  });

  return {
    close: () => {
      worker.terminate();
    },
    send: (ask) => {
      worker.postMessage(ask, { transfer: [] });
    },
  } satisfies ImportThread;
};

const tabImport = createImportStore(spawnWorker);

export const useImportRun = () =>
  useSyncExternalStore(tabImport.subscribe, tabImport.get, tabImport.get);

export const startImport = tabImport.start;
export const stopImport = tabImport.stop;

export const importUnloadAsks = (run: ImportRun, session: TabSession) =>
  session.kind === "live" && isRunning(run);

export const useImportUnloadAsk = (session: TabSessionStore) => {
  useEffect(() => {
    const asksOnUnload = (event: BeforeUnloadEvent) => {
      if (importUnloadAsks(tabImport.get(), session.get())) {
        event.preventDefault();
      }
    };

    window.addEventListener("beforeunload", asksOnUnload);

    return () => {
      window.removeEventListener("beforeunload", asksOnUnload);
    };
  }, [session]);
};
