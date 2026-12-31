import { createHash } from "node:crypto";

import { FILE_MAX_BYTES } from "@repo/contract/vault/vault-schema";
import type { DbExecutor, DbTransaction } from "@repo/db/drizzle-client";
import { db } from "@repo/db/drizzle-client";
import { accessKey, meaning, vault, vaultFile } from "@repo/db/drizzle-schema";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";

import { startReading } from "../meaning/read-notes.ts";
import { RefusalError } from "./refusal-error.ts";

const HELD = isNotNull(vaultFile.hash);

export const hashOf = (content: Buffer | string) =>
  createHash("sha256").update(content).digest("hex");

// WARNING: Postgres refuses text that holds a NUL, and a file as UTF-8 can't hold half a character.
const isKeepable = (text: string) => !text.includes("\0") && !/\p{Surrogate}/u.test(text);

export const canKeep = (text: string) =>
  isKeepable(text) && Buffer.byteLength(text) <= FILE_MAX_BYTES;

export const listFiles = async (userId: string, from: DbExecutor = db) =>
  await from
    .select({
      bytes: vaultFile.bytes,
      modifiedAt: vaultFile.modifiedAt,
      path: vaultFile.path,
    })
    .from(vaultFile)
    .where(and(eq(vaultFile.userId, userId), HELD));

export const countFiles = async (userId: string) =>
  await db.$count(vaultFile, and(eq(vaultFile.userId, userId), HELD));

export const findFile = async (userId: string, path: string, from: DbExecutor = db) => {
  const [file] = await from
    .select({ data: vaultFile.data, hash: vaultFile.hash, text: vaultFile.text })
    .from(vaultFile)
    .where(and(eq(vaultFile.userId, userId), eq(vaultFile.path, path), HELD));

  return file ?? null;
};

const hashesOf = async (userId: string, paths: readonly string[], from: DbExecutor) => {
  const rows = await from
    .select({ hash: vaultFile.hash, path: vaultFile.path })
    .from(vaultFile)
    .where(and(eq(vaultFile.userId, userId), inArray(vaultFile.path, [...paths]), HELD));

  return new Map(rows.map(({ hash, path }) => [path, hash]));
};

const changesIn = (userId: string, first: number, tx: DbTransaction) => {
  let revision = first;

  const write = async (
    path: string,
    content: Pick<typeof vaultFile.$inferInsert, "bytes" | "data" | "hash" | "text">,
    modifiedAt: Date,
  ) => {
    revision += 1;
    const row = { ...content, modifiedAt, revision };

    await tx
      .insert(vaultFile)
      .values({ ...row, path, userId })
      .onConflictDoUpdate({ set: row, target: [vaultFile.userId, vaultFile.path] });
  };

  return {
    find: async (path: string) => await findFile(userId, path, tx),

    hashesOf: async (paths: readonly string[]) => await hashesOf(userId, paths, tx),

    list: async () => await listFiles(userId, tx),

    async notesHolding(prefix: string, part: string) {
      const rows = await tx
        .select({ path: vaultFile.path, text: vaultFile.text })
        .from(vaultFile)
        .where(
          and(
            eq(vaultFile.userId, userId),
            sql`starts_with(lower(${vaultFile.path}), lower(${prefix}))`,
            sql`position(lower(${part}) in lower(${vaultFile.text})) > 0`,
          ),
        );

      return rows.map(({ path, text }) => ({ path, text: text ?? "" }));
    },

    async namesake(path: string) {
      const [file] = await tx
        .select({ path: vaultFile.path })
        .from(vaultFile)
        .where(
          and(
            eq(vaultFile.userId, userId),
            sql`lower(${vaultFile.path}) = lower(${path})`,
            sql`${vaultFile.path} <> ${path}`,
            HELD,
          ),
        );

      return file?.path ?? null;
    },

    async putImage(path: string, data: Buffer) {
      const hash = hashOf(data);
      await write(path, { bytes: data.length, data, hash, text: null }, new Date());

      return hash;
    },

    async putText(path: string, text: string, modifiedAt = new Date()) {
      const bytes = Buffer.byteLength(text);

      if (bytes > FILE_MAX_BYTES) {
        throw new RefusalError(
          `"${path}" would be ${String(bytes)} bytes, and a file holds ${String(FILE_MAX_BYTES)} at most. Split it.`,
        );
      }

      if (!isKeepable(text)) {
        throw new RefusalError(`"${path}" would hold characters a text file can't.`);
      }

      const hash = hashOf(text);
      await write(path, { bytes, data: null, hash, text }, modifiedAt);

      return hash;
    },

    async remove(path: string) {
      await write(path, { bytes: 0, data: null, hash: null, text: null }, new Date());
    },

    revision: () => revision,
  };
};

/**
 * One person's files while a change holds them. `namesake` is another file whose name differs from a
 * path only in case, and `notesHolding` finds a part of a text whatever its case.
 */
export type VaultChanges = ReturnType<typeof changesIn>;

/**
 * Changes a person's files, all of `change` or none of it. One change goes at a time, so nothing
 * comes between what it reads and what it writes. What changed is then read for its meaning.
 */
export const changeVault = async <T>(
  userId: string,
  change: (files: VaultChanges) => Promise<T>,
) => {
  const { answer, changed } = await db.transaction(async (tx) => {
    const [held] = await tx
      .insert(vault)
      .values({ userId })
      .onConflictDoUpdate({ set: { revision: sql`${vault.revision}` }, target: vault.userId })
      .returning({ revision: vault.revision });

    const before = held?.revision ?? 0;
    const files = changesIn(userId, before, tx);
    const answered = await change(files);
    const revision = files.revision();

    await tx.update(vault).set({ revision }).where(eq(vault.userId, userId));

    return { answer: answered, changed: revision > before };
  });

  if (changed) {
    startReading(userId);
  }

  return answer;
};

/** Deletes a person's copy here, and lets go of the devices that kept it level with theirs. */
export const removeVault = async (userId: string) => {
  await db.transaction(async (tx) => {
    // WARNING: a device still connected would take the empty copy for its own notes deleted.
    await tx.delete(accessKey).where(and(eq(accessKey.userId, userId), eq(accessKey.kind, "sync")));
    // WARNING: left on, the next vault connected would go to the model before anyone was asked.
    await tx.delete(meaning).where(eq(meaning.userId, userId));
    await tx.delete(vault).where(eq(vault.userId, userId));
    await tx.delete(vaultFile).where(eq(vaultFile.userId, userId));
  });
};

export const vaultRevision = async (userId: string) => {
  const [held] = await db
    .select({ revision: vault.revision })
    .from(vault)
    .where(eq(vault.userId, userId));

  return held?.revision ?? 0;
};
