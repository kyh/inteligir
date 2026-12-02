import { setImmediate as nextTask } from "node:timers/promises";

import { DrizzleQueryError } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

import { deferBackgroundWith, scheduleBackground } from "./background.ts";

describe("work run after a response", () => {
  it("waits for the scheduler the app hands in", async () => {
    const deferred: (() => Promise<void>)[] = [];
    let ran = 0;

    deferBackgroundWith((run) => {
      deferred.push(run);
    });

    try {
      scheduleBackground(async () => {
        ran += 1;
      }, "jobs");
      await nextTask();

      assert.strictEqual(ran, 0);

      await Promise.all(
        deferred.map(async (run) => {
          await run();
        }),
      );

      assert.strictEqual(ran, 1);
    } finally {
      globalThis.deferServiceBackground = undefined;
    }
  });

  it("runs at once where the scheduler refuses, as after() does outside a request", async () => {
    let ran = 0;

    deferBackgroundWith(() => {
      throw new Error("outside a request scope");
    });

    try {
      scheduleBackground(async () => {
        ran += 1;
      }, "jobs");
      await nextTask();

      assert.strictEqual(ran, 1);
    } finally {
      globalThis.deferServiceBackground = undefined;
    }
  });

  it("logs a failed query's statement and never its parameters", async () => {
    const logged = mock.method(console, "error");

    try {
      scheduleBackground(async () => {
        await Promise.resolve();
        throw new DrizzleQueryError(
          "insert into item_body values ($1)",
          ["the note's words"],
          new Error("boom"),
        );
      }, "jobs");
      await nextTask();

      assert.partialDeepStrictEqual(logged.mock.calls[0]?.arguments[0], {
        event: "background-failed",
        label: "jobs",
        message: "Failed query: insert into item_body values ($1)",
      });
      assert.ok(
        !JSON.stringify(logged.mock.calls.map((call) => call.arguments)).includes(
          "the note's words",
        ),
      );
    } finally {
      logged.mock.restore();
    }
  });
});
