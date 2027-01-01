import { setTimeout } from "node:timers/promises";

import { FILE_MAX_BYTES } from "@repo/contract/vault/vault-schema";
import type { Db } from "@repo/db/drizzle-client";
import { getSiteDb, getVaultDb, isFirstRefused } from "@repo/db/drizzle-client";
import { accessKey } from "@repo/db/drizzle-schema-site";
import {
  event,
  meaning,
  notePassage,
  noteReading,
  vault,
  vaultFile,
  vaultUpload,
  workflowChange,
  workflowRun,
  workflowRunStep,
} from "@repo/db/drizzle-schema-vault";
import { and, eq, inArray, isNotNull, notInArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

import { startReading } from "../meaning/read-notes.ts";
import { arrivedAttachments, attachmentData, forgetUpload, keepForMove } from "./attachments.ts";
import type { Attachment } from "./attachments.ts";
import { hashOf } from "./content-hash.ts";
import { RefusalError } from "./refusal-error.ts";

const HELD = isNotNull(vaultFile.hash);

const ACCOUNT_MAX_BYTES = 1_000_000_000;

// WARNING: each row counts for this much at least, deleted files too, or a vault of empty notes never fills.
const ROW_MIN_BYTES = 1000;

/** A file's text in lower case. */
export const FOLDED_TEXT = sql`coalesce(${vaultFile.folded}, lower(${vaultFile.text}), '')`;

// WARNING: only the properties are read: Turso's server answers 10 MB at most, and many notes can hold one link.
const TOP = sql<string>`substr(${vaultFile.text}, 1, instr(substr(${vaultFile.text}, 4), char(10) || '---') + 8)`;

const nameOf = (path: string) => path.toLowerCase();

const lowerAsSqlite = (text: string) =>
  text.replaceAll(/[A-Z]+/gu, (letters) => letters.toLowerCase());

const foldedOf = (text: string) => {
  const folded = text.toLowerCase();

  return folded === lowerAsSqlite(text) ? null : folded;
};

// WARNING: SQLite's functions stop at a NUL, and a file as UTF-8 can't hold half a character.
const isKeepable = (text: string) => !text.includes("\0") && !/\p{Surrogate}/u.test(text);

export const canKeep = (text: string) =>
  isKeepable(text) && Buffer.byteLength(text) <= FILE_MAX_BYTES;

export const listFiles = async (userId: string) =>
  await getVaultDb(userId)
    .select({
      bytes: vaultFile.bytes,
      modifiedAt: vaultFile.modifiedAt,
      path: vaultFile.path,
    })
    .from(vaultFile)
    .where(HELD);

export const countFiles = async (userId: string) =>
  await getVaultDb(userId).$count(vaultFile, HELD);

export const findFile = async (userId: string, path: string) => {
  const [file] = await getVaultDb(userId)
    .select({ bytes: vaultFile.bytes, hash: vaultFile.hash, text: vaultFile.text })
    .from(vaultFile)
    .where(and(eq(vaultFile.path, path), HELD));

  return file ?? null;
};

export const vaultRevision = async (userId: string) => {
  const [held] = await getVaultDb(userId).select({ revision: vault.revision }).from(vault);

  return held?.revision ?? 0;
};

type FileRow = Omit<typeof vaultFile.$inferInsert, "data"> & { data: Buffer | SQL<Buffer> | null };

const writeOf = (db: Db, row: FileRow) =>
  db.insert(vaultFile).values(row).onConflictDoUpdate({ set: row, target: vaultFile.path });

const changesIn = (userId: string, first: number) => {
  const db = getVaultDb(userId);
  const sizes = new Map<string, number>();
  const writes: BatchItem<"sqlite">[] = [];
  let last = first;

  const write = (
    path: string,
    content: Pick<FileRow, "bytes" | "data" | "folded" | "hash" | "text">,
    modifiedAt = new Date(),
  ) => {
    last += 1;
    const revision = last;
    sizes.set(path, content.bytes);
    writes.push(writeOf(db, { ...content, modifiedAt, name: nameOf(path), path, revision }));
  };

  const files = {
    arrived: async (wanted: readonly Attachment[]) => await arrivedAttachments(userId, wanted),

    find: async (path: string) => await findFile(userId, path),

    list: async () => await listFiles(userId),

    async named(paths: readonly string[]) {
      return await db
        .select({ hash: vaultFile.hash, path: vaultFile.path })
        .from(vaultFile)
        .where(and(inArray(vaultFile.name, paths.map(nameOf)), HELD));
    },

    async notesHolding(prefix: string, part: string) {
      const start = nameOf(prefix);

      return await db
        .select({ path: vaultFile.path, top: TOP })
        .from(vaultFile)
        .where(
          and(
            sql`substr(${vaultFile.name}, 1, length(${start})) = ${start}`,
            sql`instr(${FOLDED_TEXT}, ${part.toLowerCase()}) > 0`,
          ),
        );
    },

    putAttachment(path: string, { bytes, hash }: Attachment, modifiedAt?: Date) {
      const data = attachmentData(userId, hash);
      write(path, { bytes, data, folded: null, hash, text: null }, modifiedAt);
      writes.push(forgetUpload(userId, hash));
    },

    putImage(path: string, data: Buffer) {
      write(path, { bytes: data.length, data, folded: null, hash: hashOf(data), text: null });
    },

    putText(path: string, text: string, modifiedAt?: Date) {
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
      write(path, { bytes, data: null, folded: foldedOf(text), hash, text }, modifiedAt);

      return hash;
    },

    remove(path: string) {
      writes.push(...keepForMove(userId, path));
      write(path, { bytes: 0, data: null, folded: null, hash: null, text: null });
    },
  };

  return { files, last: () => last, sizes, writes };
};

/**
 * One person's files as a change finds them. What it writes is kept once it is through, so until then
 * it reads the files as they were. `named` finds these paths whatever their case. `notesHolding`
 * finds a part of a text whatever its case, and answers the top of each: its properties.
 */
export type VaultChanges = ReturnType<typeof changesIn>["files"];

const TRIES = 12;

const PAUSE_MS = 40;

const refuseOverfull = async (userId: string, sizes: ReadonlyMap<string, number>) => {
  const [untouched] = await getVaultDb(userId)
    .select({
      bytes: sql`coalesce(sum(max(${vaultFile.bytes}, ${ROW_MIN_BYTES})), 0)`.mapWith(Number),
    })
    .from(vaultFile)
    .where(notInArray(vaultFile.path, [...sizes.keys()]));

  let bytes = untouched?.bytes ?? 0;

  for (const size of sizes.values()) {
    bytes += Math.max(size, ROW_MIN_BYTES);
  }

  if (bytes > ACCOUNT_MAX_BYTES) {
    throw new RefusalError(
      "Your vault is full here: this site keeps 1 GB for each account. Delete some notes or attachments first.",
    );
  }
};

/**
 * Changes a person's files, all of `change` or none of it. When another change got in between what it
 * read and what it writes, `change` runs again on the files as they are then. What it wrote is then
 * read for its meaning. `along` is kept with it or not at all.
 */
export const changeVault = async <T>(
  userId: string,
  change: (files: VaultChanges) => Promise<T> | T,
  {
    along,
    tries = TRIES,
  }: { along?: (answer: T) => readonly BatchItem<"sqlite">[]; tries?: number } = {},
): Promise<T> => {
  const first = await vaultRevision(userId);
  const { files, last, sizes, writes } = changesIn(userId, first);
  const answer = await change(files);

  if (writes.length === 0) {
    return answer;
  }

  await refuseOverfull(userId, sizes);

  const db = getVaultDb(userId);
  const now = sql`coalesce((select ${vault.revision} from ${vault}), 0)`;
  // WARNING: this comes first and gives NULL, which the column refuses, once the revision has moved on.
  const revision = sql`case when ${now} = ${first} then ${last()} end`;

  const claim = db
    .insert(vault)
    .values({ revision })
    .onConflictDoUpdate({ set: { revision: sql`excluded.revision` }, target: vault.only });

  try {
    await db.batch([claim, ...writes, ...(along?.(answer) ?? [])]);
    startReading(userId);

    return answer;
  } catch (error) {
    if (!isFirstRefused(error)) {
      throw error;
    }

    if (tries === 1) {
      throw new RefusalError("The vault is busy with other changes. Try again in a minute.");
    }
  }

  await setTimeout(Math.random() * PAUSE_MS * (TRIES - tries + 1));

  return await changeVault(userId, change, { along, tries: tries - 1 });
};

/** Deletes a person's copy here, and lets go of the devices that kept it level with theirs. */
export const removeVault = async (userId: string) => {
  // WARNING: this comes first: a device still connected would take the empty copy for its own notes deleted.
  await getSiteDb()
    .delete(accessKey)
    .where(and(eq(accessKey.userId, userId), eq(accessKey.kind, "sync")));

  const db = getVaultDb(userId);
  // WARNING: left on, search by meaning would send the next vault to the model before anyone was asked.
  await db.batch([
    db.delete(meaning),
    db.delete(noteReading),
    db.delete(notePassage),
    db.delete(vault),
    db.delete(vaultFile),
    db.delete(vaultUpload),
    db.delete(event),
    db.delete(workflowChange),
    db.delete(workflowRun),
    db.delete(workflowRunStep),
  ]);
};
