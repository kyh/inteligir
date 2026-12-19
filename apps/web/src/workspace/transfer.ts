import { useEffect } from "react";
import type { z } from "zod";
import { createStore } from "zustand/vanilla";

import type { TabSession, TabSessionStore } from "./cloud/workspace-context.tsx";

export interface TransferThread<Ask> {
  readonly send: (ask: Ask) => void;
  readonly close: () => void;
}

export interface TransferEvents<News> {
  readonly heard: (news: News) => void;
  readonly broke: () => void;
}

export const workerThread = <News>(
  worker: Worker,
  schema: z.ZodType<News>,
  events: TransferEvents<News>,
) => {
  worker.addEventListener("message", (event) => {
    const news = schema.safeParse(event.data);

    if (news.success) {
      events.heard(news.data);
    } else {
      events.broke();
    }
  });
  worker.addEventListener("error", events.broke);
  worker.addEventListener("messageerror", events.broke);

  return {
    close: () => {
      worker.terminate();
    },
    send: (ask) => {
      worker.postMessage(ask, { transfer: [] });
    },
  } satisfies TransferThread<unknown>;
};

export const createTransfer = <Run, Ask, News>({
  idle,
  running,
  spawn,
  stopped,
  failed,
}: {
  readonly idle: Run;
  readonly running: (run: Run) => boolean;
  readonly spawn: (events: TransferEvents<News>) => TransferThread<Ask>;
  readonly stopped: (run: Run) => Run;
  readonly failed: (run: Run) => Run;
}) => {
  const { getState: get, setState, subscribe } = createStore<Run>(() => idle);
  let thread: TransferThread<Ask> | null = null;

  const update = (run: Run) => {
    if (!running(run)) {
      const finished = thread;
      thread = null;
      finished?.close();
    }

    setState(run, true);
  };

  const start = (ask: Ask, initial: Run, receive: (run: Run, news: News) => Run) => {
    if (running(get())) {
      return;
    }

    let started: TransferThread<Ask>;

    const publish = (run: Run) => {
      if (thread === started) {
        update(run);
      }
    };

    const broke = () => {
      publish(failed(get()));
    };

    try {
      started = spawn({
        broke,
        heard: (news) => {
          if (thread === started) {
            publish(receive(get(), news));
          }
        },
      });
    } catch {
      update(failed(initial));

      return;
    }

    thread = started;
    update(initial);

    if (thread === started) {
      try {
        started.send(ask);
      } catch {
        broke();
      }
    }
  };

  return {
    get,
    start,
    stop: () => {
      const run = get();

      if (running(run)) {
        update(stopped(run));
      }
    },
    subscribe,
  };
};

export const useTransferUnload = <Run>(
  session: TabSessionStore,
  get: () => Run,
  asks: (run: Run, current: TabSession) => boolean,
) => {
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (asks(get(), session.get())) {
        event.preventDefault();
      }
    };

    window.addEventListener("beforeunload", beforeUnload);

    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [session, get, asks]);
};
