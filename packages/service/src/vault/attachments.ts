import { PART_MAX_BYTES } from "@repo/contract/vault/device-contract";
import { getVaultDb } from "@repo/db/drizzle-client";
import { vaultFile, vaultUpload } from "@repo/db/drizzle-schema-vault";
import { and, asc, eq, inArray, isNotNull, lt, sql } from "drizzle-orm";

import { hashOf } from "./content-hash.ts";
import { RefusalError } from "./refusal-error.ts";

const DAY_MS = 86_400_000;

const UPLOADS_MAX_BYTES = 100_000_000;

/** What an attachment holds, by its hash, and how much that is. */
export interface Attachment {
  readonly bytes: number;
  readonly hash: string;
}

const UPLOADED_BYTES = sql`coalesce(sum(length(${vaultUpload.data})), 0)`.mapWith(Number);

const isUploaded = async (userId: string, { bytes, hash }: Attachment) => {
  const db = getVaultDb(userId);

  const [uploaded] = await db
    .select({ bytes: UPLOADED_BYTES })
    .from(vaultUpload)
    .where(eq(vaultUpload.hash, hash));

  if (uploaded?.bytes !== bytes) {
    return false;
  }

  const parts = await db
    .select({ data: vaultUpload.data })
    .from(vaultUpload)
    .where(eq(vaultUpload.hash, hash))
    .orderBy(asc(vaultUpload.position));

  return parts.length > 0 && hashOf(Buffer.concat(parts.map(({ data }) => data))) === hash;
};

/** The hashes of those that are here whole, in a file or uploaded for one. */
export const arrivedAttachments = async (userId: string, wanted: readonly Attachment[]) => {
  const arrived = new Set<string>();

  if (wanted.length === 0) {
    return arrived;
  }

  const held = await getVaultDb(userId)
    .select({ hash: vaultFile.hash })
    .from(vaultFile)
    .where(
      and(
        inArray(
          vaultFile.hash,
          wanted.map(({ hash }) => hash),
        ),
        isNotNull(vaultFile.data),
      ),
    );

  for (const { hash } of held) {
    arrived.add(hash ?? "");
  }

  for (const attachment of wanted) {
    // oxlint-disable-next-line no-await-in-loop -- one at a time keeps one attachment in memory
    if (!arrived.has(attachment.hash) && (await isUploaded(userId, attachment))) {
      arrived.add(attachment.hash);
    }
  }

  return arrived;
};

/** An attachment's bytes, put together in the database: they never travel back to it. */
export const attachmentData = (userId: string, hash: string) => {
  const db = getVaultDb(userId);

  const inFile = db
    .select({ data: vaultFile.data })
    .from(vaultFile)
    .where(and(eq(vaultFile.hash, hash), isNotNull(vaultFile.data)))
    .limit(1);

  const uploaded = db
    .select({
      data: sql`unhex(group_concat(hex(${vaultUpload.data}), '' order by ${vaultUpload.position}))`,
    })
    .from(vaultUpload)
    .where(eq(vaultUpload.hash, hash));

  return sql<Buffer>`coalesce((${inFile}), (${uploaded}))`;
};

export const forgetUpload = (userId: string, hash: string) =>
  getVaultDb(userId).delete(vaultUpload).where(eq(vaultUpload.hash, hash));

/** Keeps what a file holds as it is removed, for the file it may be moved to. */
export const keepForMove = (userId: string, path: string) => {
  const db = getVaultDb(userId);
  const isLeaving = and(eq(vaultFile.path, path), isNotNull(vaultFile.data));
  const leaving = db.select({ hash: vaultFile.hash }).from(vaultFile).where(isLeaving);

  return [
    db.delete(vaultUpload).where(inArray(vaultUpload.hash, leaving)),
    db.insert(vaultUpload).select(
      db
        .select({
          data: vaultFile.data,
          hash: vaultFile.hash,
          position: sql`0`.as("position"),
          uploadedAt: sql`${Date.now()}`.as("uploaded_at"),
        })
        .from(vaultFile)
        .where(isLeaving),
    ),
  ];
};

/** Keeps a part of an attachment until the change that names its hash, for a day at most. */
export const keepPart = async (
  userId: string,
  { data, hash, position }: { data: Buffer; hash: string; position: number },
) => {
  const db = getVaultDb(userId);
  await db.delete(vaultUpload).where(lt(vaultUpload.uploadedAt, new Date(Date.now() - DAY_MS)));
  const [waiting] = await db.select({ bytes: UPLOADED_BYTES }).from(vaultUpload);

  if ((waiting?.bytes ?? 0) + data.length > UPLOADS_MAX_BYTES) {
    throw new RefusalError("Too many attachments are on their way at once. Try again tomorrow.");
  }

  const part = { data, uploadedAt: new Date() };

  await db
    .insert(vaultUpload)
    .values({ ...part, hash, position })
    .onConflictDoUpdate({ set: part, target: [vaultUpload.hash, vaultUpload.position] });
};

/** An attachment's bytes after the first `from`, or null once the file holds something else. */
export const readPart = async (
  userId: string,
  { from, hash, path }: { from: number; hash: string; path: string },
) => {
  const [part] = await getVaultDb(userId)
    .select({
      // WARNING: SQLite's substr of an empty blob is null, which would read as no file at all.
      data: sql<ArrayBuffer>`coalesce(substr(${vaultFile.data}, ${from + 1}, ${PART_MAX_BYTES}), x'')`,
    })
    .from(vaultFile)
    .where(and(eq(vaultFile.path, path), eq(vaultFile.hash, hash), isNotNull(vaultFile.data)));

  return part === undefined ? null : Buffer.from(part.data);
};
