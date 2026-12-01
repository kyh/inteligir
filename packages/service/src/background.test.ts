import { setImmediate as nextTask } from "node:timers/promises";

import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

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

      expect(ran).toBe(0);

      await Promise.all(
        deferred.map(async (run) => {
          await run();
        }),
      );

      expect(ran).toBe(1);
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

      expect(ran).toBe(1);
    } finally {
      globalThis.deferServiceBackground = undefined;
    }
  });

  it("logs a failed query's statement and never its parameters", async () => {
    const logged = vi.spyOn(console, "error");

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

      expect(logged.mock.calls[0]?.[0]).toMatchObject({
        event: "background-failed",
        label: "jobs",
        message: "Failed query: insert into item_body values ($1)",
      });
      expect(JSON.stringify(logged.mock.calls)).not.toContain("the note's words");
    } finally {
      logged.mockRestore();
    }
  });
});
