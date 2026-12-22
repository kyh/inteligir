import { deferred } from "@repo/contract/deferred";
import { db } from "@repo/db/drizzle-client";
import { job } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { asc, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { makeAccount } from "../test-support/workspace.fixture.ts";
import { askJobs, finishJob, leaseJobs, retryJob } from "./job-queue.ts";
import type { JobAsk } from "./job-queue.ts";

const SECOND = 1000;
const START = 1_700_000_000_000;

const sweepAsk = (accountId: string, at: number) =>
  ({
    accountId,
    id: `sweep:test:${String(at)}`,
    kind: "meaning",
    payload: { ids: [String(at)] },
  }) satisfies JobAsk;

const batchOf = (accountId: string, n: number) =>
  Array.from({ length: n }, (_, at) => sweepAsk(accountId, at));

const leaseSweeps = async (accountId: string, now: number, limit = 1) =>
  await leaseJobs(db, { accountId, limit, now });

const leaseNext = async (accountId: string, now: number) => {
  const [lease] = await leaseSweeps(accountId, now);

  if (lease === undefined) {
    throw new Error("no job was due");
  }

  return lease;
};

const rowsOf = async (accountId: string) =>
  await db
    .select({ attempts: job.attempts, id: job.id, payload: job.payload, runAt: job.runAt })
    .from(job)
    .where(eq(job.accountId, accountId))
    .orderBy(asc(job.id));

dbSuite("the job table", () => {
  it("hands two drains leasing at once disjoint rows, passing over the rows the other holds", async () => {
    const accountId = await makeAccount();
    await askJobs(db, batchOf(accountId, 5), START);
    const holding = deferred();
    const held = deferred<readonly string[]>();

    const first = db.transaction(async (tx) => {
      const taken = await leaseJobs(tx, { accountId, limit: 3, now: START });
      held.resolve(taken.map(({ id }) => id));
      await holding.promise;
    });

    try {
      const firsts = await held.promise;
      const seconds = await leaseSweeps(accountId, START, 10);
      assert.strictEqual(firsts.length, 3);
      assert.strictEqual(seconds.length, 2);
      assert.strictEqual(new Set([...firsts, ...seconds.map(({ id }) => id)]).size, 5);
    } finally {
      holding.resolve();
      await first;
    }

    const rows = await rowsOf(accountId);
    assert.deepStrictEqual(
      rows.map(({ attempts }) => attempts),
      [1, 1, 1, 1, 1],
    );
    assert.deepStrictEqual(await leaseSweeps(accountId, START + 299 * SECOND), []);
    const leased = await leaseSweeps(accountId, START + 300 * SECOND, 10);
    assert.strictEqual(leased.length, 5);
  });

  it("leases only the account it is asked for", async () => {
    const mine = await makeAccount();
    const theirs = await makeAccount();
    await askJobs(db, [sweepAsk(mine, 0), sweepAsk(theirs, 0)], START);
    const leased = await leaseSweeps(mine, START, 10);
    assert.deepStrictEqual(
      leased.map(({ accountId, id }) => ({ accountId, id })),
      [{ accountId: mine, id: "sweep:test:0" }],
    );
    const theirRows = await rowsOf(theirs);
    assert.strictEqual(theirRows.length, 1);
    assert.partialDeepStrictEqual(theirRows, [{ attempts: 0 }]);
    const myRows = await rowsOf(mine);
    assert.strictEqual(myRows.length, 1);
    assert.partialDeepStrictEqual(myRows, [{ attempts: 1, id: "sweep:test:0" }]);
  });

  it("waits 30 s after a first failure, then 60 s, doubling to an hour at most", async () => {
    const accountId = await makeAccount();
    await askJobs(db, [sweepAsk(accountId, 0)], START);
    const runs: number[] = [];
    const waits: number[] = [];
    let now = START;

    for (let run = 1; run <= 9; run += 1) {
      const lease = await leaseNext(accountId, now);
      runs.push(lease.attempts);
      await retryJob(db, lease, now);
      const [row] = await rowsOf(accountId);
      const next = row?.runAt ?? now;
      assert.deepStrictEqual(await leaseSweeps(accountId, next - 1), []);
      waits.push((next - now) / SECOND);
      now = next;
    }

    assert.deepStrictEqual(runs, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.deepStrictEqual(waits, [30, 60, 120, 240, 480, 960, 1920, 3600, 3600]);
  });

  it("keeps an ask made while the job ran, which its run's end neither drops nor puts off", async () => {
    const accountId = await makeAccount();
    const asked = sweepAsk(accountId, 0);
    await askJobs(db, [asked], START);
    const lease = await leaseNext(accountId, START);
    const again = START + 10 * SECOND;
    await askJobs(db, [{ ...asked, payload: { ids: ["again"] } }], again);
    await finishJob(db, lease);
    await retryJob(db, lease, again);
    assert.deepStrictEqual(await rowsOf(accountId), [
      { attempts: 0, id: asked.id, payload: { ids: ["again"] }, runAt: again },
    ]);

    const rerun = await leaseNext(accountId, again);
    assert.partialDeepStrictEqual(rerun, { attempts: lease.attempts, payload: { ids: ["again"] } });
    await finishJob(db, lease);
    const left = await rowsOf(accountId);
    assert.strictEqual(left.length, 1);
    await finishJob(db, rerun);
    assert.deepStrictEqual(await rowsOf(accountId), []);
  });
});
