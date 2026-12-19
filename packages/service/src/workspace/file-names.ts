import type { DbExecutor } from "@repo/db/drizzle-client";
import { changeSetBlob, blob, file, fileBlob } from "@repo/db/workspace-schema";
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
    .select({ name: file.originalName })
    .from(fileBlob)
    .innerJoin(file, and(eq(file.accountId, fileBlob.accountId), eq(file.id, fileBlob.fileId)))
    .where(
      and(eq(fileBlob.accountId, accountId), eq(fileBlob.sha256, sha), eq(file.originalSha, sha)),
    )
    .orderBy(asc(file.savedAt), asc(file.id));

  const names = rows.map((row) => row.name).filter((name) => name !== null);

  return asked !== null && names.includes(asked) ? asked : (names[0] ?? null);
};

export const nameFileBlobs = async (
  tx: DbExecutor,
  accountId: string,
  fileId: string,
  shas: readonly string[],
  now: number,
) => {
  const named = await tx
    .select({ sha256: fileBlob.sha256 })
    .from(fileBlob)
    .where(and(eq(fileBlob.accountId, accountId), eq(fileBlob.fileId, fileId)));

  const before = new Set(named.map((row) => row.sha256));
  const after = new Set(shas);
  const dropped = [...before].filter((sha) => !after.has(sha));
  const added = [...after].filter((sha) => !before.has(sha));

  if (dropped.length > 0) {
    await tx
      .delete(fileBlob)
      .where(
        and(
          eq(fileBlob.accountId, accountId),
          eq(fileBlob.fileId, fileId),
          inArray(fileBlob.sha256, dropped),
        ),
      );
  }

  if (added.length > 0) {
    await tx.insert(fileBlob).values(added.map((sha256) => ({ accountId, fileId, sha256 })));
  }

  await touch(tx, accountId, [...dropped, ...added], now);
};

export const nameNewFileBlobs = async (
  tx: DbExecutor,
  accountId: string,
  names: readonly { readonly fileId: string; readonly shas: readonly string[] }[],
  now: number,
) => {
  const rows = names.flatMap(({ fileId, shas }) =>
    [...new Set(shas)].map((sha256) => ({ accountId, fileId, sha256 })),
  );

  for (const chunk of chunksOf(rows, 1000)) {
    await tx.insert(fileBlob).values(chunk);
  }

  await touch(tx, accountId, [...new Set(rows.map((row) => row.sha256))], now);
};

export const dropFileBlobs = async (
  tx: DbExecutor,
  accountId: string,
  fileIds: readonly string[],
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
              .select({ sha256: fileBlob.sha256 })
              .from(fileBlob)
              .where(and(eq(fileBlob.accountId, accountId), anyOf(fileBlob.fileId, fileIds))),
            tx
              .select({ sha256: changeSetBlob.sha256 })
              .from(changeSetBlob)
              .where(
                and(eq(changeSetBlob.accountId, accountId), anyOf(changeSetBlob.fileId, fileIds)),
              ),
          ),
        ),
      ),
    );
};

export const holdSetFiles = async (
  tx: DbExecutor,
  entry: { readonly accountId: string; readonly changeSetId: string; readonly fileId: string },
  shas: readonly string[],
  now: number,
) => {
  if (shas.length === 0) {
    return;
  }

  const { accountId, changeSetId, fileId } = entry;

  const added = await tx
    .insert(changeSetBlob)
    .values([...new Set(shas)].map((sha256) => ({ accountId, changeSetId, fileId, sha256 })))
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
  fileIds: readonly string[],
  now: number,
) => {
  const { accountId, changeSetId } = set;

  const dropped = await tx
    .delete(changeSetBlob)
    .where(
      and(
        eq(changeSetBlob.accountId, accountId),
        eq(changeSetBlob.changeSetId, changeSetId),
        anyOf(changeSetBlob.fileId, fileIds),
      ),
    )
    .returning({ sha256: changeSetBlob.sha256 });

  await touch(tx, accountId, [...new Set(dropped.map((row) => row.sha256))], now);
};
