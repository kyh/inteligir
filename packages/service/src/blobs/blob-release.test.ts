import { randomUUID } from "node:crypto";

import { deferred } from "@repo/contract/deferred";
import { noteFixture } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import {
  changeSet,
  changeSetBlob,
  changeSetFile,
  blob,
  fileBlob,
  job,
  workspaceState,
} from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, asc, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it, mock } from "node:test";

import { drainJobs } from "../jobs/drain-jobs.ts";
import { askJobs } from "../workspace/job-queue.ts";
import { withAccountLock } from "../workspace/workspace-store.ts";
import { fileOf } from "../test-support/file-uploads.test-utils.ts";
import { makeAccount, seedBlob, seedFile } from "../test-support/workspace.fixture.ts";
import { RELEASE_RUN, releaseUnnamedBlobs } from "./blob-release.ts";
import { FILE_STORE } from "./blob-store-of.ts";
import { keepBlob } from "./keep-blob.ts";

const HOUR_MS = 60 * 60_000;
const NOW = Date.now();
const OLD = NOW - 25 * HOUR_MS;

const workspaceOf = async () => {
  const accountId = await makeAccount();
  await db.insert(workspaceState).values({ accountId });

  return accountId;
};

const releaseTries = () => {
  const { tries } = RELEASE_RUN;

  if (tries.kind !== "at-most") {
    throw new Error("a release is tried until it is done");
  }

  return tries.max;
};

const release = async (now = NOW) =>
  await db.transaction(async (tx) => await releaseUnnamedBlobs(tx, now));

const heldShas = async (accountId: string) => {
  const rows = await db
    .select({ sha256: blob.sha256 })
    .from(blob)
    .where(eq(blob.accountId, accountId))
    .orderBy(asc(blob.sha256));

  return rows.map(({ sha256 }) => sha256);
};

const pathnameOf = async (accountId: string, sha: string) => {
  const [row] = await db
    .select({ pathname: blob.pathname })
    .from(blob)
    .where(and(eq(blob.accountId, accountId), eq(blob.sha256, sha)));

  if (row === undefined) {
    throw new Error("the account holds no such file");
  }

  return row.pathname;
};

const named = async (accountId: string, sha: string) => {
  const { id } = await seedFile(accountId, { fields: noteFixture() });
  await db.insert(fileBlob).values({ accountId, fileId: id, sha256: sha });
};

const heldBySet = async (accountId: string, sha: string) => {
  const { id: fileId } = await seedFile(accountId, { fields: noteFixture() });
  const changeSetId = randomUUID();
  await db
    .insert(changeSet)
    .values({ accountId, id: changeSetId, threadId: randomUUID(), turn: 1 });
  await db.insert(changeSetFile).values({ accountId, changeSetId, inverse: [], fileId });
  await db.insert(changeSetBlob).values({ accountId, changeSetId, fileId, sha256: sha });
};

dbSuite("housekeeping's blob release", () => {
  it("lets go a blob unnamed past a day and asks its object's removal, keeping a named, held or recent one", async () => {
    const accountId = await workspaceOf();
    const [unnamed, fileNamed, setHeld, recent] = ["a", "b", "c", "d"].map((hex) => hex.repeat(64));

    if (
      unnamed === undefined ||
      fileNamed === undefined ||
      setHeld === undefined ||
      recent === undefined
    ) {
      throw new Error("four shas were made");
    }

    for (const sha of [unnamed, fileNamed, setHeld]) {
      await seedBlob(accountId, sha, { touchedAt: OLD });
    }

    await seedBlob(accountId, recent, { touchedAt: NOW - 23 * HOUR_MS });
    await named(accountId, fileNamed);
    await heldBySet(accountId, setHeld);
    const gone = await pathnameOf(accountId, unnamed);

    assert.ok((await release()) >= 1);
    assert.deepStrictEqual(await heldShas(accountId), [fileNamed, setHeld, recent]);

    const asked = await db
      .select({ id: job.id, kind: job.kind, payload: job.payload })
      .from(job)
      .where(eq(job.accountId, accountId));

    assert.deepStrictEqual(asked, [
      { id: `release:${gone}`, kind: "blob-release", payload: { pathname: gone } },
    ]);
  });

  it("passes over an account a write holds, and takes it on its next run", async () => {
    const accountId = await workspaceOf();
    const sha = "e".repeat(64);
    await seedBlob(accountId, sha, { touchedAt: OLD });
    const holding = deferred();
    const held = deferred();

    const holder = withAccountLock(accountId, async () => {
      held.resolve();
      await holding.promise;
    });

    try {
      await held.promise;
      await release();
      assert.deepStrictEqual(await heldShas(accountId), [sha]);
    } finally {
      holding.resolve();
      await holder;
    }

    await release();
    assert.deepStrictEqual(await heldShas(accountId), []);
  });

  it("removes the object from the store by the job the release asked", async () => {
    const accountId = await makeAccount();
    const { bytes, sha } = fileOf("a cover no file names any more");
    const kept = await keepBlob({ accountId, actor: { kind: "fill" } }, bytes, "image/png");
    assert.deepStrictEqual(kept, { ok: true, value: sha });
    const pathname = await pathnameOf(accountId, sha);
    assert.notStrictEqual(await FILE_STORE.head(pathname), null);

    await db.update(blob).set({ touchedAt: OLD }).where(eq(blob.accountId, accountId));
    await release(Date.now());
    assert.deepStrictEqual(await drainJobs({ accountId, budgetMs: 10_000 }), {
      dropped: 0,
      failed: 0,
      ran: 1,
    });
    assert.strictEqual(await FILE_STORE.head(pathname), null);
    assert.deepStrictEqual(await db.select().from(job).where(eq(job.accountId, accountId)), []);
  });

  it("removes nothing a row still names", async () => {
    const accountId = await makeAccount();
    const { bytes, sha } = fileOf("a cover a late settle asked to let go");
    await keepBlob({ accountId, actor: { kind: "fill" } }, bytes, "image/png");
    const pathname = await pathnameOf(accountId, sha);
    await askJobs(
      db,
      [{ accountId, id: `release:${pathname}`, kind: "blob-release", payload: { pathname } }],
      Date.now(),
    );
    assert.partialDeepStrictEqual(await drainJobs({ accountId, budgetMs: 10_000 }), { ran: 1 });
    assert.notStrictEqual(await FILE_STORE.head(pathname), null);
  });

  it("stops asking a removal the store keeps refusing after its tries, logged once", async () => {
    const accountId = await makeAccount();
    const { bytes, sha } = fileOf("a cover the store won't let go");
    await keepBlob({ accountId, actor: { kind: "fill" } }, bytes, "image/png");
    const pathname = await pathnameOf(accountId, sha);
    await db.update(blob).set({ touchedAt: OLD }).where(eq(blob.accountId, accountId));
    await release(Date.now());

    const tries = releaseTries();

    const remove = mock.method(FILE_STORE, "remove", async () => {
      await Promise.reject(new Error("the store is down"));
    });

    const logged = mock.method(console, "error");

    try {
      for (let drain = 0; drain <= tries; drain += 1) {
        await drainJobs({ accountId, budgetMs: 10_000 });
        await db.update(job).set({ runAt: Date.now() }).where(eq(job.accountId, accountId));
      }

      assert.strictEqual(remove.mock.callCount(), tries);
      const calls = logged.mock.calls.map((call) => call.arguments);
      assert.strictEqual(calls.length, tries + 1);
      assert.partialDeepStrictEqual(
        calls.slice(0, tries),
        Array.from({ length: tries }, () => [{ event: "job-failed" }]),
      );
      assert.deepStrictEqual(calls.at(-1), [{ event: "file-release-exhausted", pathname, tries }]);
    } finally {
      remove.mock.restore();
      logged.mock.restore();
    }

    assert.deepStrictEqual(await db.select().from(job).where(eq(job.accountId, accountId)), []);
    assert.notStrictEqual(await FILE_STORE.head(pathname), null);
  });
});
