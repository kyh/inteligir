import { createORPCErrorFromJson } from "@orpc/client";
import { toast } from "@repo/ui/lib/toast";
import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";

import {
  bulkAfter,
  bulkShown,
  bulkStarted,
  chunkedCalls,
  driveBulk,
  runBulk,
} from "./bulk-actions.ts";
import type { BulkJob, BulkMove, BulkState } from "./bulk-actions.ts";

afterEach(() => {
  mock.restoreAll();
});

const runChunked = async <T>({
  chunk,
  files,
  run,
  ...job
}: Omit<BulkJob, "calls"> & {
  readonly chunk: number;
  readonly files: readonly T[];
  readonly run: (chunk: readonly T[]) => Promise<number>;
}) => {
  await runBulk({ ...job, calls: chunkedCalls(files, chunk, run) });
};

const closing = (sentence: string) =>
  toast.getToasts().find((shown) => "title" in shown && shown.title === sentence);

describe("a bulk verb", () => {
  it("counts only what each chunk changed", async () => {
    const success = mock.method(toast, "success");
    await runChunked({
      chunk: 1,
      done: (count) => `Moved ${String(count)} to Reading`,
      files: ["a.md", "taken.md", "b.md"],
      past: "moved",
      run: async ([path]) => await Promise.resolve(path === "taken.md" ? 0 : 1),
      verb: "Moving",
    });
    assert.strictEqual(success.mock.calls.at(-1)?.arguments[0], "Moved 2 to Reading");
    assert.strictEqual(success.mock.callCount(), 1);
  });

  it("says so when none changed", async () => {
    const success = mock.method(toast, "success");
    const failed = mock.method(toast, "error");

    const job = {
      chunk: 5,
      done: (count: number) => `Moved ${String(count)} to Reading`,
      past: "moved",
      run: async () => await Promise.resolve(0),
      verb: "Moving",
    };

    await runChunked({ ...job, files: Array.from({ length: 12 }, (_, at) => String(at)) });
    assert.strictEqual(
      failed.mock.calls.at(-1)?.arguments[0],
      "None of these 12 files could be moved.",
    );
    await runChunked({ ...job, files: ["taken.md"] });
    assert.strictEqual(failed.mock.calls.at(-1)?.arguments[0], "That file couldn't be moved.");
    assert.strictEqual(success.mock.callCount(), 0);
  });

  it("says nothing for a run with nothing in it", async () => {
    const said = [mock.method(toast, "success"), mock.method(toast, "error")];
    await runChunked({
      chunk: 1,
      done: (count) => `Moved ${String(count)} to Reading`,
      files: [],
      past: "moved",
      run: async () => await Promise.resolve(0),
      verb: "Moving",
    });

    for (const toastKind of said) {
      assert.strictEqual(toastKind.mock.callCount(), 0);
    }
  });

  it("words a failure that changed nothing as a failure, not as someone stopping it", async () => {
    const failed = mock.method(toast, "error");

    const job = {
      chunk: 500,
      done: (count: number) => `Deleted ${String(count)} forever.`,
      past: "deleted",
      run: async () => await Promise.reject(new Error("the socket closed")),
      verb: "Deleting",
    };

    await runChunked({ ...job, files: Array.from({ length: 12 }, (_, at) => String(at)) });
    assert.strictEqual(
      failed.mock.calls.at(-1)?.arguments[0],
      "None of these 12 files could be deleted. The workspace didn't answer.",
    );
  });

  it("counts what changed when it stops, not what it tried", async () => {
    const failed = mock.method(toast, "error");
    let asked = 0;
    await runChunked({
      chunk: 2,
      done: (count) => `Moved ${String(count)} to Reading`,
      files: ["a", "b", "c", "d", "e"],
      past: "moved",
      run: async () => {
        asked += 1;

        if (asked === 2) {
          throw new Error("the socket closed");
        }

        return await Promise.resolve(1);
      },
      verb: "Moving",
    });
    assert.strictEqual(
      failed.mock.calls.at(-1)?.arguments[0],
      "Stopped after 1 of 5. The workspace didn't answer.",
    );
  });

  it("stops at a chunk that fails, says how far it got, and lets a refusal say its own sentence", async () => {
    const failed = mock.method(toast, "error");
    const asked: (readonly string[])[] = [];

    const job = {
      chunk: 2,
      done: (count: number) => `Deleted ${String(count)}`,
      files: ["a", "b", "c", "d", "e"],
      past: "deleted",
      verb: "Deleting",
    };

    const stopsAtTheSecond = (cause: Error) => async (chunk: readonly string[]) => {
      asked.push(chunk);

      if (asked.length === 2) {
        throw cause;
      }

      return await Promise.resolve(chunk.length);
    };

    await runChunked({ ...job, run: stopsAtTheSecond(new Error("the socket closed")) });
    assert.strictEqual(
      failed.mock.calls.at(-1)?.arguments[0],
      "Stopped after 2 of 5. The workspace didn't answer.",
    );
    assert.deepStrictEqual(asked, [
      ["a", "b"],
      ["c", "d"],
    ]);

    asked.length = 0;

    const refusal = createORPCErrorFromJson({
      code: "QUOTA",
      data: undefined,
      defined: true,
      message: "Your workspace is full.",
    });

    await runChunked({ ...job, run: stopsAtTheSecond(refusal) });
    assert.strictEqual(
      failed.mock.calls.at(-1)?.arguments[0],
      "Stopped after 2 of 5. Your workspace is full.",
    );
  });

  it("names what it runs over when that is no file", async () => {
    const failed = mock.method(toast, "error");

    const job = {
      chunk: 1,
      done: (count: number) => `Saved ${String(count)}`,
      noun: "link",
      past: "saved",
      run: async () => await Promise.resolve(0),
      verb: "Saving",
    };

    await runChunked({ ...job, files: ["https://example.com"] });
    assert.strictEqual(failed.mock.calls.at(-1)?.arguments[0], "That link couldn't be saved.");
    await runChunked({ ...job, files: ["https://example.com", "https://example.org"] });
    assert.strictEqual(
      failed.mock.calls.at(-1)?.arguments[0],
      "None of these 2 links could be saved.",
    );
  });

  it("shows a call that takes a while from the first, with nothing after it to stop", async () => {
    const running = mock.method(toast, "loading");
    await runChunked({
      chunk: 1,
      done: (count) => `Added ${String(count)}`,
      files: ["photo.png"],
      past: "added",
      run: async () => await Promise.resolve(1),
      show: "always",
      verb: "Adding",
    });
    assert.deepStrictEqual(
      running.mock.calls.map(({ arguments: [title, options] }) => [title, options?.action]),
      [["Adding 1 of 1…", undefined]],
    );
  });

  it("offers Stop only while a call after the one in flight is left, and counts through it", async () => {
    const running = mock.method(toast, "loading");
    await runChunked({
      chunk: 2,
      done: (count) => `Moved ${String(count)} to Reading`,
      files: ["a", "b", "c"],
      past: "moved",
      run: async (chunk) => await Promise.resolve(chunk.length),
      verb: "Moving",
    });
    assert.strictEqual(running.mock.callCount(), 2);
    assert.partialDeepStrictEqual(
      running.mock.calls.map((call) => call.arguments),
      [
        ["Moving 2 of 3…", { action: { label: "Stop" } }],
        ["Moving 3 of 3…", { action: undefined }],
      ],
    );
  });

  it("puts the job's button on a closing toast where any changed, stopped or not", async () => {
    const undo = { label: "Undo", onClick: mock.fn() };

    const job = {
      action: () => undo,
      chunk: 1,
      done: (count: number) => `Put ${String(count)} in Deleted`,
      files: ["a", "b"],
      past: "put in Deleted",
      verb: "Deleting",
    };

    let asked = 0;

    const secondFails = async () => {
      asked += 1;

      return asked === 2 ? await Promise.reject(new Error("the socket closed")) : 1;
    };

    await runChunked({ ...job, run: async () => await Promise.resolve(1) });
    await runChunked({ ...job, run: secondFails });
    await runChunked({
      ...job,
      run: async () => await Promise.reject(new Error("the socket closed")),
    });

    assert.partialDeepStrictEqual(closing("Put 2 in Deleted"), { action: undo });
    assert.partialDeepStrictEqual(closing("Stopped after 1 of 2. The workspace didn't answer."), {
      action: undo,
    });
    assert.ok(
      "action" in
        (closing("None of these 2 files could be put in Deleted. The workspace didn't answer.") ??
          {}),
    );
  });

  for (const [_case, run, sentence] of [
    ["done", async () => await Promise.resolve(1), "Moved 2 to Reading"],
    [
      "changed nothing",
      async () => await Promise.resolve(0),
      "None of these 2 files could be moved.",
    ],
    [
      "failed",
      async () => await Promise.reject(new Error("the socket closed")),
      "None of these 2 files could be moved. The workspace didn't answer.",
    ],
  ] as const) {
    it(`offers no Stop on the toast of a run that ${_case}`, async () => {
      await runChunked({
        chunk: 1,
        done: (count) => `Moved ${String(count)} to Reading`,
        files: ["a", "b"],
        past: "moved",
        run,
        verb: "Moving",
      });
      const shown = closing(sentence);
      assert.notStrictEqual(shown, undefined);
      assert.ok(shown === undefined || !("action" in shown) || shown.action === undefined);
    });
  }
});

const MOVING = {
  done: (count: number) => `Moved ${String(count)} to Reading`,
  past: "moved",
  verb: "Moving",
};

const after = (moves: readonly BulkMove[], total = 5) => {
  let state: BulkState = bulkStarted(total);

  for (const move of moves) {
    state = bulkAfter(state, move);
  }

  return state;
};

describe(bulkAfter.name, () => {
  it("counts what each call answered, and offers Stop only while a call is left after the one asked", () => {
    const asking = after([
      { kind: "ask", size: 2 },
      { count: 2, kind: "answer" },
      { kind: "ask", size: 3 },
    ]);

    assert.deepStrictEqual(bulkShown(asking, MOVING), {
      kind: "loading",
      sentence: "Moving 5 of 5…",
      stop: false,
    });
    assert.deepStrictEqual(bulkShown(after([{ kind: "ask", size: 2 }]), MOVING), {
      kind: "loading",
      sentence: "Moving 2 of 5…",
      stop: true,
    });
  });

  it("stops at the next call once Stop is pressed, and a Stop during the last call lands the run", () => {
    const stopped = after([
      { kind: "ask", size: 2 },
      { kind: "stop" },
      { count: 2, kind: "answer" },
      { kind: "ask", size: 3 },
    ]);

    assert.deepStrictEqual(bulkShown(stopped, MOVING), {
      kind: "info",
      sentence: "Stopped after 2 of 5.",
    });

    const finished = after([
      { kind: "ask", size: 5 },
      { kind: "stop" },
      { count: 5, kind: "answer" },
      { kind: "finish" },
    ]);

    assert.deepStrictEqual(bulkShown(finished, MOVING), {
      kind: "success",
      sentence: "Moved 5 to Reading",
    });
  });

  it("ends at a refusal, and nothing moves a run that ended", () => {
    const failed = after([
      { kind: "ask", size: 2 },
      { error: new Error("the socket closed"), kind: "refuse" },
    ]);

    assert.deepStrictEqual(bulkShown(failed, MOVING), {
      kind: "error",
      sentence: "None of these 5 files could be moved. The workspace didn't answer.",
    });
    assert.strictEqual(bulkAfter(failed, { count: 2, kind: "answer" }), failed);
    assert.strictEqual(bulkAfter(failed, { kind: "finish" }), failed);
  });
});

describe(driveBulk.name, () => {
  it("stops before the next call when Stop is pressed while a call is in flight", async () => {
    const asked: (readonly string[])[] = [];
    let stop: (() => void) | null = null;

    const ended = await driveBulk(
      chunkedCalls(["a", "b", "c"], 1, async (chunk) => {
        asked.push(chunk);
        stop?.();

        return await Promise.resolve(chunk.length);
      }),
      (_state, stopRun) => {
        stop = stopRun;
      },
    );

    assert.deepStrictEqual(asked, [["a"]]);
    assert.deepStrictEqual(ended, { kind: "stopped", changed: 1, total: 3 });
  });
});

describe("a verb over a scope the grid read in part", () => {
  it("shows its one call from the first, and closes on the count the workspace answered", async () => {
    const running = mock.method(toast, "loading");
    const success = mock.method(toast, "success");
    await runBulk({
      ...MOVING,
      calls: [{ run: async () => await Promise.resolve(8513), size: 8512 }],
      show: "always",
    });
    assert.deepStrictEqual(
      running.mock.calls.map(({ arguments: [title, options] }) => [title, options?.action]),
      [["Moving 8,512 of 8,512…", undefined]],
    );
    assert.strictEqual(success.mock.calls.at(-1)?.arguments[0], "Moved 8513 to Reading");
  });
});
