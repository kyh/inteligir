import { refusalText } from "@repo/contract/rpc/refusal-text";
import { toast } from "@repo/ui/lib/toast";
import { formatCount } from "@repo/ui/lib/plural";

interface ToastAction {
  readonly label: string;
  readonly onClick: () => void;
}

export interface BulkCall {
  readonly size: number;
  readonly run: () => Promise<number>;
}

export interface BulkWords {
  readonly verb: string;
  readonly past: string;
  readonly noun?: string;
  readonly done: (count: number) => string;
}

export interface BulkJob extends BulkWords {
  readonly calls: readonly BulkCall[];
  readonly show?: "always";
  readonly action?: () => ToastAction | undefined;
}

export type BulkState =
  | {
      readonly kind: "running";
      readonly total: number;
      readonly asked: number;
      readonly changed: number;
      readonly stopping: boolean;
    }
  | { readonly kind: "done"; readonly total: number; readonly changed: number }
  | { readonly kind: "stopped"; readonly total: number; readonly changed: number }
  | {
      readonly kind: "failed";
      readonly total: number;
      readonly changed: number;
      readonly error: unknown;
    };

export type BulkMove =
  | { readonly kind: "ask"; readonly size: number }
  | { readonly kind: "answer"; readonly count: number }
  | { readonly kind: "refuse"; readonly error: unknown }
  | { readonly kind: "stop" }
  | { readonly kind: "finish" };

export const chunkedCalls = <T>(
  files: readonly T[],
  size: number,
  run: (chunk: readonly T[]) => Promise<number>,
) => {
  const calls: BulkCall[] = [];
  const step = Math.max(1, size);

  for (let start = 0; start < files.length; start += step) {
    const chunk = files.slice(start, start + step);
    calls.push({ run: async () => await run(chunk), size: chunk.length });
  }

  return calls;
};

export const bulkStarted = (total: number) =>
  ({ asked: 0, kind: "running", changed: 0, stopping: false, total }) satisfies BulkState;

export const bulkAfter = (state: BulkState, move: BulkMove) => {
  if (state.kind !== "running") {
    return state;
  }

  const { changed, total } = state;

  switch (move.kind) {
    case "ask": {
      return (
        state.stopping
          ? { kind: "stopped", changed, total }
          : { ...state, asked: state.asked + move.size }
      ) satisfies BulkState;
    }

    case "answer": {
      return { ...state, changed: changed + Math.max(0, move.count) } satisfies BulkState;
    }

    case "refuse": {
      return { error: move.error, kind: "failed", changed, total } satisfies BulkState;
    }

    case "stop": {
      return { ...state, stopping: true } satisfies BulkState;
    }

    case "finish": {
      return { kind: "done", changed, total } satisfies BulkState;
    }

    default: {
      throw new Error(`unexpected ${String(move satisfies never)}`);
    }
  }
};

type BulkShown =
  | { readonly kind: "loading"; readonly sentence: string; readonly stop: boolean }
  | { readonly kind: "success" | "info" | "error"; readonly sentence: string };

const noneWritten = (total: number, { noun = "file", past }: BulkWords) =>
  total === 1
    ? `That ${noun} couldn't be ${past}.`
    : `None of these ${formatCount(total)} ${noun}s could be ${past}.`;

const stoppedAfter = (changed: number, total: number) =>
  `Stopped after ${formatCount(changed)} of ${formatCount(total)}.`;

export const bulkShown = (state: BulkState, words: BulkWords) => {
  switch (state.kind) {
    case "running": {
      return {
        kind: "loading",
        sentence: `${words.verb} ${formatCount(state.asked)} of ${formatCount(state.total)}…`,
        stop: state.asked < state.total,
      } satisfies BulkShown;
    }

    case "done": {
      return (
        state.changed === 0
          ? { kind: "error", sentence: noneWritten(state.total, words) }
          : { kind: "success", sentence: words.done(state.changed) }
      ) satisfies BulkShown;
    }

    case "stopped": {
      return {
        kind: "info",
        sentence: stoppedAfter(state.changed, state.total),
      } satisfies BulkShown;
    }

    case "failed": {
      const reached =
        state.changed === 0
          ? noneWritten(state.total, words)
          : stoppedAfter(state.changed, state.total);

      return {
        kind: "error",
        sentence: `${reached} ${refusalText(state.error, "The workspace didn't answer.")}`,
      } satisfies BulkShown;
    }

    default: {
      throw new Error(`unexpected ${String(state satisfies never)}`);
    }
  }
};

export const driveBulk = async (
  calls: readonly BulkCall[],
  say: (state: BulkState, stop: () => void) => void,
) => {
  let total = 0;

  for (const call of calls) {
    total += call.size;
  }

  let state: BulkState = bulkStarted(total);

  if (total === 0) {
    return state;
  }

  const stop = () => {
    state = bulkAfter(state, { kind: "stop" });
  };

  const moved = (move: BulkMove) => {
    state = bulkAfter(state, move);
    say(state, stop);

    return state.kind === "running";
  };

  for (const call of calls) {
    if (!moved({ kind: "ask", size: call.size })) {
      return state;
    }

    let count = 0;

    try {
      count = await call.run();
    } catch (error) {
      moved({ error, kind: "refuse" });

      return state;
    }

    state = bulkAfter(state, { count, kind: "answer" });
  }

  moved({ kind: "finish" });

  return state;
};

export const runBulk = async (job: BulkJob) => {
  const shown = job.show === "always" || job.calls.length > 1;
  const id = `bulk-${String(Date.now())}-${String(Math.random())}`;

  await driveBulk(job.calls, (state, stop) => {
    const said = bulkShown(state, job);

    if (said.kind !== "loading") {
      toast[said.kind](said.sentence, {
        action: state.changed > 0 ? job.action?.() : undefined,
        duration: said.kind === "error" ? 6000 : 4000,
        id,
      });
    } else if (shown) {
      toast.loading(said.sentence, {
        action: said.stop ? { label: "Stop", onClick: stop } : undefined,
        duration: Number.POSITIVE_INFINITY,
        id,
      });
    }
  });
};
