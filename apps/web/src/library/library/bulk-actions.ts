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
  readonly show?: "many" | "always";
  readonly action?: () => ToastAction | undefined;
}

export type BulkState =
  | {
      readonly kind: "running";
      readonly total: number;
      readonly asked: number;
      readonly landed: number;
      readonly stopping: boolean;
    }
  | { readonly kind: "landed"; readonly total: number; readonly landed: number }
  | { readonly kind: "stopped"; readonly total: number; readonly landed: number }
  | {
      readonly kind: "failed";
      readonly total: number;
      readonly landed: number;
      readonly error: unknown;
    };

export type BulkMove =
  | { readonly kind: "ask"; readonly size: number }
  | { readonly kind: "answer"; readonly count: number }
  | { readonly kind: "refuse"; readonly error: unknown }
  | { readonly kind: "stop" }
  | { readonly kind: "finish" };

export const chunkedCalls = <T>(
  items: readonly T[],
  size: number,
  run: (chunk: readonly T[]) => Promise<number>,
) => {
  const calls: BulkCall[] = [];
  const step = Math.max(1, size);

  for (let start = 0; start < items.length; start += step) {
    const chunk = items.slice(start, start + step);
    calls.push({ run: async () => await run(chunk), size: chunk.length });
  }

  return calls;
};

export const bulkStarted = (total: number) =>
  ({ asked: 0, kind: "running", landed: 0, stopping: false, total }) satisfies BulkState;

export const bulkAfter = (state: BulkState, move: BulkMove) => {
  if (state.kind !== "running") {
    return state;
  }

  const { landed, total } = state;

  switch (move.kind) {
    case "ask": {
      return (
        state.stopping
          ? { kind: "stopped", landed, total }
          : { ...state, asked: state.asked + move.size }
      ) satisfies BulkState;
    }

    case "answer": {
      return { ...state, landed: landed + Math.max(0, move.count) } satisfies BulkState;
    }

    case "refuse": {
      return { error: move.error, kind: "failed", landed, total } satisfies BulkState;
    }

    case "stop": {
      return { ...state, stopping: true } satisfies BulkState;
    }

    case "finish": {
      return { kind: "landed", landed, total } satisfies BulkState;
    }

    default: {
      throw new Error(`unexpected ${String(move satisfies never)}`);
    }
  }
};

type BulkShown =
  | { readonly kind: "loading"; readonly sentence: string; readonly stop: boolean }
  | { readonly kind: "success" | "info" | "error"; readonly sentence: string };

const noneLanded = (total: number, { noun = "item", past }: BulkWords) =>
  total === 1
    ? `That ${noun} couldn't be ${past}.`
    : `None of these ${formatCount(total)} ${noun}s could be ${past}.`;

const stoppedAfter = (landed: number, total: number) =>
  `Stopped after ${formatCount(landed)} of ${formatCount(total)}.`;

export const bulkShown = (state: BulkState, words: BulkWords) => {
  switch (state.kind) {
    case "running": {
      return {
        kind: "loading",
        sentence: `${words.verb} ${formatCount(state.asked)} of ${formatCount(state.total)}…`,
        stop: state.asked < state.total,
      } satisfies BulkShown;
    }

    case "landed": {
      return (
        state.landed === 0
          ? { kind: "error", sentence: noneLanded(state.total, words) }
          : { kind: "success", sentence: words.done(state.landed) }
      ) satisfies BulkShown;
    }

    case "stopped": {
      return {
        kind: "info",
        sentence: stoppedAfter(state.landed, state.total),
      } satisfies BulkShown;
    }

    case "failed": {
      const reached =
        state.landed === 0
          ? noneLanded(state.total, words)
          : stoppedAfter(state.landed, state.total);

      return {
        kind: "error",
        sentence: `${reached} ${refusalText(state.error, "The library didn't answer.")}`,
      } satisfies BulkShown;
    }

    default: {
      throw new Error(`unexpected ${String(state satisfies never)}`);
    }
  }
};

export const runBulk = async (job: BulkJob) => {
  let total = 0;

  for (const call of job.calls) {
    total += call.size;
  }

  if (total === 0) {
    return;
  }

  const shown = job.show === "always" || job.calls.length > 1;
  const id = `bulk-${String(Date.now())}-${String(Math.random())}`;
  let state: BulkState = bulkStarted(total);

  const stopButton: ToastAction = {
    label: "Stop",
    onClick: () => {
      state = bulkAfter(state, { kind: "stop" });
    },
  };

  const say = (next: BulkState) => {
    state = next;
    const said = bulkShown(state, job);

    if (said.kind !== "loading") {
      toast[said.kind](said.sentence, {
        action: state.landed > 0 ? job.action?.() : undefined,
        duration: said.kind === "error" ? 6000 : 4000,
        id,
      });
    } else if (shown) {
      toast.loading(said.sentence, {
        action: said.stop ? stopButton : undefined,
        duration: Number.POSITIVE_INFINITY,
        id,
      });
    }

    return state.kind === "running";
  };

  for (const call of job.calls) {
    if (!say(bulkAfter(state, { kind: "ask", size: call.size }))) {
      return;
    }

    try {
      state = bulkAfter(state, { count: await call.run(), kind: "answer" });
    } catch (error) {
      say(bulkAfter(state, { error, kind: "refuse" }));

      return;
    }
  }

  say(bulkAfter(state, { kind: "finish" }));
};
