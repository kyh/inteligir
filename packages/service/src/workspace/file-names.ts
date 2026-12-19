import type { DbExecutor } from "@repo/db/drizzle-client";
import { changeSetBlob, blob, item, itemBlob } from "@repo/db/workspace-schema";
import { and, asc, eq, inArray } from "drizzle-orm";
import { union } from "drizzle-orm/pg-core";

import { anyOf, chunksOf } from "./set-sql.ts";

const touch = async (tx: DbExecutor, accountId: string, shas: readonly string[], now: number) => {
  if (shas.length > 0) {
    await tx
      .update(blob)
      .set({ touchedAt: now })
      .where(and(eq(blob.accountId, accountId), anyOf(blob.sha256, shas)));
  }
};

export const missingFiles = async (tx: DbExecutor, accountId: string, shas: readonly string[]) => {
  const unique = [...new Set(shas)];

  if (unique.length === 0) {
    return [] satisfies string[];
  }

  const held = await tx
    .select({ sha256: blob.sha256 })
    .from(blob)
    .where(and(eq(blob.accountId, accountId), inArray(blob.sha256, unique)));

  const known = new Set(held.map((row) => row.sha256));

  return unique.filter((sha) => !known.has(sha)).toSorted();
};

export interface HeldFile {
  readonly bytes: number;
  readonly createdAt: number;
  readonly mime: string;
  readonly pathname: string;
}

const HELD_FILE = {
  bytes: blob.bytes,
  createdAt: blob.createdAt,
  mime: blob.mime,
  pathname: blob.pathname,
};

const fileIs = (accountId: string, sha: string) =>
  and(eq(blob.accountId, accountId), eq(blob.sha256, sha));

export const fileOf = async (tx: DbExecutor, accountId: string, sha: string) => {
  const [row] = await tx.select(HELD_FILE).from(blob).where(fileIs(accountId, sha));

  return row ?? null;
};

export const touchBlob = async (tx: DbExecutor, accountId: string, sha: string, now: number) => {
  const [row] = await tx
    .update(blob)
    .set({ touchedAt: now })
    .where(fileIs(accountId, sha))
    .returning(HELD_FILE);

  return row ?? null;
};

export const servedNameOf = async (
  tx: DbExecutor,
  accountId: string,
  sha: string,
  asked: string | null,
) => {
  const rows = await tx
    .select({ name: item.originalName })
    .from(itemBlob)
    .innerJoin(item, and(eq(item.accountId, itemBlob.accountId), eq(item.id, itemBlob.itemId)))
    .where(
      and(eq(itemBlob.accountId, accountId), eq(itemBlob.sha256, sha), eq(item.originalSha, sha)),
    )
    .orderBy(asc(item.savedAt), asc(item.id));

  const names = rows.map((row) => row.name).filter((name) => name !== null);

  return asked !== null && names.includes(asked) ? asked : (names[0] ?? null);
};

export const nameItemFiles = async (
  tx: DbExecutor,
  accountId: string,
  itemId: string,
  shas: readonly string[],
  now: number,
) => {
  const named = await tx
    .select({ sha256: itemBlob.sha256 })
    .from(itemBlob)
    .where(and(eq(itemBlob.accountId, accountId), eq(itemBlob.itemId, itemId)));

  const before = new Set(named.map((row) => row.sha256));
  const after = new Set(shas);
  const dropped = [...before].filter((sha) => !after.has(sha));
  const added = [...after].filter((sha) => !before.has(sha));

  if (dropped.length > 0) {
    await tx
      .delete(itemBlob)
      .where(
        and(
          eq(itemBlob.accountId, accountId),
          eq(itemBlob.itemId, itemId),
          inArray(itemBlob.sha256, dropped),
        ),
      );
  }

  if (added.length > 0) {
    await tx.insert(itemBlob).values(added.map((sha256) => ({ accountId, itemId, sha256 })));
  }

  await touch(tx, accountId, [...dropped, ...added], now);
};

export const nameNewItemFiles = async (
  tx: DbExecutor,
  accountId: string,
  names: readonly { readonly itemId: string; readonly shas: readonly string[] }[],
  now: number,
) => {
  const rows = names.flatMap(({ itemId, shas }) =>
    [...new Set(shas)].map((sha256) => ({ accountId, itemId, sha256 })),
  );

  for (const chunk of chunksOf(rows, 1000)) {
    await tx.insert(itemBlob).values(chunk);
  }

  await touch(tx, accountId, [...new Set(rows.map((row) => row.sha256))], now);
};

export const dropItemFiles = async (
  tx: DbExecutor,
  accountId: string,
  itemIds: readonly string[],
  now: number,
) => {
  await tx
    .update(blob)
    .set({ touchedAt: now })
    .where(
      and(
        eq(blob.accountId, accountId),
        inArray(
          blob.sha256,
          union(
            tx
              .select({ sha256: itemBlob.sha256 })
              .from(itemBlob)
              .where(and(eq(itemBlob.accountId, accountId), anyOf(itemBlob.itemId, itemIds))),
            tx
              .select({ sha256: changeSetBlob.sha256 })
              .from(changeSetBlob)
              .where(
                and(eq(changeSetBlob.accountId, accountId), anyOf(changeSetBlob.itemId, itemIds)),
              ),
          ),
        ),
      ),
    );
};

export const holdSetFiles = async (
  tx: DbExecutor,
  entry: { readonly accountId: string; readonly changeSetId: string; readonly itemId: string },
  shas: readonly string[],
  now: number,
) => {
  if (shas.length === 0) {
    return;
  }

  const { accountId, changeSetId, itemId } = entry;

  const added = await tx
    .insert(changeSetBlob)
    .values([...new Set(shas)].map((sha256) => ({ accountId, changeSetId, itemId, sha256 })))
    .onConflictDoNothing()
    .returning({ sha256: changeSetBlob.sha256 });

  await touch(
    tx,
    accountId,
    added.map((row) => row.sha256),
    now,
  );
};

export const releaseSetFiles = async (
  tx: DbExecutor,
  set: { readonly accountId: string; readonly changeSetId: string },
  itemIds: readonly string[],
  now: number,
) => {
  const { accountId, changeSetId } = set;

  const dropped = await tx
    .delete(changeSetBlob)
    .where(
      and(
        eq(changeSetBlob.accountId, accountId),
        eq(changeSetBlob.changeSetId, changeSetId),
        anyOf(changeSetBlob.itemId, itemIds),
      ),
    )
    .returning({ sha256: changeSetBlob.sha256 });

  await touch(tx, accountId, [...new Set(dropped.map((row) => row.sha256))], now);
};
