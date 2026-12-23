import { db } from "@repo/db/drizzle-client";
import { job } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it, mock } from "node:test";
import { z } from "zod";

import { makeAccount } from "../test-support/workspace.fixture.ts";
import { drainJobs } from "./drain-jobs.ts";
import { JOB_RUNS, leasedRun } from "./job-kinds.ts";
import type { JobRuns } from "./job-kinds.ts";
import type { JobRun } from "../workspace/job-queue.ts";
import { askJobs } from "../workspace/job-queue.ts";

const BUDGET_MS = 10_000;

const batchSchema = z.object({ ids: z.array(z.string()) });

type Batch = z.output<typeof batchSchema>;

const UNTIL_DONE: JobRun<Batch>["tries"] = { kind: "until-done" };

const sweepsBy = (
  outcome: (
    batch: Batch,
    job: { readonly attempts: number; readonly final: boolean },
  ) => "done" | "retry",
  tries: JobRun<Batch>["tries"] = UNTIL_DONE,
) => {
  const seen: { accountId: string; attempts: number; final: boolean; ids: string[] }[] = [];

  const run: JobRun<Batch> = {
    payload: batchSchema,
    run: async (batch, attempt) => {
      seen.push({ ...attempt, ids: batch.ids });

      return await Promise.resolve(outcome(batch, attempt));
    },
    tries,
  };

  const runs: JobRuns = { ...JOB_RUNS, meaning: leasedRun(run) };

  return { runs, seen };
};

const askSweeps = async (accountId: string, batches: readonly string[]) => {
  await askJobs(
    db,
    batches.map((batch) => ({
      accountId,
      id: `sweep:${batch}`,
      kind: "meaning" as const,
      payload: { ids: [batch] },
    })),
    Date.now(),
  );
};

const rowsOf = async (accountId: string) =>
  await db
    .select({ attempts: job.attempts, id: job.id, runAt: job.runAt })
    .from(job)
    .where(eq(job.accountId, accountId));

const dueNow = async (accountId: string) => {
  await db.update(job).set({ runAt: Date.now() }).where(eq(job.accountId, accountId));
};

dbSuite("the drain", () => {
  it("runs each due job of the account once and ends it", async () => {
    const accountId = await makeAccount();
    await askSweeps(accountId, ["a", "b", "c"]);
    const { runs, seen } = sweepsBy(() => "done");
    assert.deepStrictEqual(await drainJobs({ accountId, budgetMs: BUDGET_MS, runs }), {
      dropped: 0,
      failed: 0,
      ran: 3,
    });
    assert.deepStrictEqual(seen.map(({ ids }) => ids.join(",")).toSorted(), ["a", "b", "c"]);
    assert.strictEqual(
      seen.every((each) => each.accountId === accountId && each.attempts === 1),
      true,
    );
    assert.deepStrictEqual(await rowsOf(accountId), []);
  });

  it("puts off a job whose run throws or asks to be tried again, by its backoff", async () => {
    const accountId = await makeAccount();
    await askSweeps(accountId, ["throws", "again"]);
    const failed = mock.method(console, "error");

    const { runs } = sweepsBy(({ ids }) => {
      if (ids.includes("throws")) {
        throw new Error("the store is down");
      }

      return "retry";
    });

    const before = Date.now();

    try {
      assert.deepStrictEqual(await drainJobs({ accountId, budgetMs: BUDGET_MS, runs }), {
        dropped: 0,
        failed: 2,
        ran: 0,
      });
      assert.partialDeepStrictEqual(
        failed.mock.calls.map((call) => call.arguments),
        [[{ event: "job-failed" }]],
      );
    } finally {
      failed.mock.restore();
    }

    const rows = await rowsOf(accountId);
    assert.strictEqual(rows.length, 2);

    for (const row of rows) {
      assert.strictEqual(row.attempts, 1);
      assert.ok(row.runAt >= before + 30_000);
      assert.ok(row.runAt <= Date.now() + 30_000);
    }
  });

  it("drops a job whose payload its kind no longer reads", async () => {
    const accountId = await makeAccount();
    await askJobs(
      db,
      [{ accountId, id: "sweep:old", kind: "meaning", payload: { verb: "an older shape" } }],
      Date.now(),
    );
    const unread = mock.method(console, "error");
    const { runs, seen } = sweepsBy(() => "done");

    try {
      assert.deepStrictEqual(await drainJobs({ accountId, budgetMs: BUDGET_MS, runs }), {
        dropped: 1,
        failed: 0,
        ran: 0,
      });
      assert.partialDeepStrictEqual(
        unread.mock.calls.map((call) => call.arguments),
        [[{ event: "job-unreadable" }]],
      );
    } finally {
      unread.mock.restore();
    }

    assert.deepStrictEqual(seen, []);
    assert.deepStrictEqual(await rowsOf(accountId), []);
  });

  it("tells a job's last try it is the last, and hands a job past its tries to exhausted once", async () => {
    const accountId = await makeAccount();
    await askSweeps(accountId, ["stuck"]);

    const handed: unknown[][] = [];

    const exhausted = async (...args: unknown[]) => {
      handed.push(args);
      await Promise.resolve();
    };

    const { runs, seen } = sweepsBy(() => "retry", { exhausted, kind: "at-most", max: 2 });

    for (let drain = 1; drain <= 4; drain += 1) {
      await drainJobs({ accountId, budgetMs: BUDGET_MS, runs });
      await dueNow(accountId);
    }

    assert.deepStrictEqual(
      seen.map(({ attempts, final }) => ({ attempts, final })),
      [
        { attempts: 1, final: false },
        { attempts: 2, final: true },
      ],
    );
    assert.strictEqual(handed.length, 1);
    assert.partialDeepStrictEqual(handed, [
      [{ ids: ["stuck"] }, { accountId, attempts: 3, id: "sweep:stuck" }],
    ]);
    assert.deepStrictEqual(await rowsOf(accountId), []);
  });

  it("leases nothing once its budget is spent", async () => {
    const accountId = await makeAccount();
    await askSweeps(accountId, ["later"]);
    const { runs } = sweepsBy(() => "done");
    assert.deepStrictEqual(await drainJobs({ accountId, budgetMs: 0, runs }), {
      dropped: 0,
      failed: 0,
      ran: 0,
    });
    const left = await rowsOf(accountId);
    assert.strictEqual(left.length, 1);
    assert.partialDeepStrictEqual(left, [{ attempts: 0 }]);
  });

  it("takes every account's due jobs when it names none, as the cron's does", async () => {
    const mine = await makeAccount();
    const theirs = await makeAccount();
    await askSweeps(mine, ["mine"]);
    await askSweeps(theirs, ["theirs"]);
    const { runs, seen } = sweepsBy(() => "done");
    await drainJobs({ accountId: null, budgetMs: BUDGET_MS, runs });
    const ours = seen.filter(({ accountId }) => accountId === mine || accountId === theirs);
    assert.deepStrictEqual(ours.map(({ ids }) => ids.join(",")).toSorted(), ["mine", "theirs"]);
    assert.deepStrictEqual(await rowsOf(mine), []);
    assert.deepStrictEqual(await rowsOf(theirs), []);
  });
});
