import { db } from "@repo/db/drizzle-client";
import type { Tx } from "@repo/db/drizzle-client";
import { changeSetBlob, changeSetPurge, blob, fileBlob } from "@repo/db/workspace-schema";
import { and, eq, lt, notExists, sql } from "drizzle-orm";
import { z } from "zod";

import { askJobs } from "../workspace/job-queue.ts";
import type { JobRun } from "../workspace/job-queue.ts";
import { idleAccounts } from "../workspace/idle-accounts.ts";
import { anyOf } from "../workspace/set-sql.ts";
import { FILE_STORE } from "./blob-store-of.ts";

export const UNNAMED_HOLD_MS = 24 * 60 * 60_000;

const releaseSchema = z.object({ pathname: z.string() });

const RELEASE_TRIES = 30;

export const releaseJobId = (pathname: string) => `release:${pathname}`;

export const releaseAsk = (pathname: string) => ({
  id: releaseJobId(pathname),
  kind: "blob-release" as const,
  payload: { pathname } satisfies z.input<typeof releaseSchema>,
});

const rowNames = async (accountId: string, pathname: string) => {
  const named = await db
    .select({ pathname: blob.pathname })
    .from(blob)
    .where(and(eq(blob.accountId, accountId), eq(blob.pathname, pathname)))
    .limit(1);

  return named.length > 0;
};

export const RELEASE_RUN: JobRun<z.output<typeof releaseSchema>> = {
  payload: releaseSchema,
  run: async ({ pathname }, { accountId }) => {
    // A settle asks this before it keeps its object, and one that died can leave the ask of another that landed.
    if (!(await rowNames(accountId, pathname))) {
      await FILE_STORE.remove(pathname);
    }

    return "done";
  },
  tries: {
    exhausted: async ({ pathname }) => {
      console.error({ event: "file-release-exhausted", pathname, tries: RELEASE_TRIES });
      await Promise.resolve();
    },
    kind: "at-most",
    max: RELEASE_TRIES,
  },
};

const namedBy = (tx: Tx, names: typeof fileBlob | typeof changeSetBlob) =>
  tx
    .select({ named: sql`1` })
    .from(names)
    .where(and(eq(names.accountId, blob.accountId), eq(names.sha256, blob.sha256)));

const keptByPurge = (tx: Tx) =>
  tx
    .select({ named: sql`1` })
    .from(changeSetPurge)
    .where(
      and(
        eq(changeSetPurge.accountId, blob.accountId),
        sql`${blob.sha256} = any(${changeSetPurge.files})`,
      ),
    );

export const releaseUnnamedBlobs = async (tx: Tx, now: number) => {
  const unnamed = and(
    lt(blob.touchedAt, now - UNNAMED_HOLD_MS),
    notExists(namedBy(tx, fileBlob)),
    notExists(namedBy(tx, changeSetBlob)),
    notExists(keptByPurge(tx)),
  );

  const held = await idleAccounts(
    tx,
    tx.selectDistinct({ accountId: blob.accountId }).from(blob).where(unnamed),
  );

  if (held.length === 0) {
    return 0;
  }

  const released = await tx
    .delete(blob)
    .where(
      and(
        anyOf(
          blob.accountId,
          held.map(({ accountId }) => accountId),
        ),
        unnamed,
      ),
    )
    .returning({ accountId: blob.accountId, pathname: blob.pathname });

  await askJobs(
    tx,
    released.map(({ accountId, pathname }) => ({ ...releaseAsk(pathname), accountId })),
    now,
  );

  return released.length;
};
