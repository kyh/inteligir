import type { DeviceChange, VaultFile } from "@repo/contract/vault/device-contract";
import { isTextPath, isVaultPath } from "@repo/contract/vault/vault-path";
import { db } from "@repo/db/drizzle-client";
import { vaultFile } from "@repo/db/drizzle-schema";
import { and, asc, eq, gt, inArray } from "drizzle-orm";

import { RefusalError } from "./refusal-error.ts";
import { canKeep, changeVault, hashOf, vaultRevision } from "./vault-store.ts";
import type { VaultChanges } from "./vault-store.ts";

const CHANGES_AT_ONCE = 2000;

// WARNING: Vercel lets one answer carry 4.5 MB, and an image grows by a third on the way.
const READ_BYTES_MAX = 2_500_000;

export const changesSince = async (userId: string, after: number) => {
  const rows = await db
    .select({ hash: vaultFile.hash, path: vaultFile.path, revision: vaultFile.revision })
    .from(vaultFile)
    .where(and(eq(vaultFile.userId, userId), gt(vaultFile.revision, after)))
    .orderBy(asc(vaultFile.revision))
    .limit(CHANGES_AT_ONCE);

  if (rows.length === 0 && (await vaultRevision(userId)) < after) {
    throw new RefusalError(
      "This site's copy was started over. Disconnect here, then connect this device again.",
    );
  }

  return {
    files: rows.map(({ hash, path }) => ({ hash, path })),
    last: rows.at(-1)?.revision ?? after,
    more: rows.length === CHANGES_AT_ONCE,
  };
};

const fileAt = async (userId: string, path: string) => {
  const [file] = await db
    .select({ data: vaultFile.data, hash: vaultFile.hash, text: vaultFile.text })
    .from(vaultFile)
    .where(and(eq(vaultFile.userId, userId), eq(vaultFile.path, path)));

  if (file === undefined || file.hash === null) {
    return { kind: "deleted", path } satisfies VaultFile;
  }

  const { data, hash, text } = file;

  return (
    data === null
      ? { hash, kind: "text", path, text: text ?? "" }
      : { data: data.toString("base64"), hash, kind: "image", path }
  ) satisfies VaultFile;
};

/** These files as they are now, as many as one answer carries. */
export const readFiles = async (userId: string, paths: readonly string[]) => {
  const sizes = await db
    .select({ bytes: vaultFile.bytes, path: vaultFile.path })
    .from(vaultFile)
    .where(and(eq(vaultFile.userId, userId), inArray(vaultFile.path, [...paths])));

  const bytesOf = new Map(sizes.map(({ bytes, path }) => [path, bytes]));
  const fitting: string[] = [];
  let room = READ_BYTES_MAX;

  for (const path of paths) {
    room -= bytesOf.get(path) ?? 0;

    if (room < 0 && fitting.length > 0) {
      break;
    }

    fitting.push(path);
  }

  return await Promise.all(fitting.map(async (path) => await fileAt(userId, path)));
};

const takeChange = async (files: VaultChanges, held: string | null, change: DeviceChange) => {
  const { base, modified, path, text } = change;

  if (!isVaultPath(path) || !isTextPath(path) || (text !== null && !canKeep(text))) {
    return "refused";
  }

  if ((text === null ? null : hashOf(text)) === held) {
    return "kept";
  }

  if (held !== base) {
    return "behind";
  }

  if (text === null) {
    await files.remove(path);

    return "kept";
  }

  if (held === null && (await files.namesake(path)) !== null) {
    return "refused";
  }

  await files.putText(path, text, new Date(modified));

  return "kept";
};

/** Takes each file whose version here is the one the device changed, and no other. */
export const takeChanges = async (userId: string, changes: readonly DeviceChange[]) =>
  await changeVault(userId, async (files) => {
    const held = await files.hashesOf(changes.map(({ path }) => path));
    const answers = [];

    for (const change of changes) {
      // oxlint-disable-next-line no-await-in-loop -- one transaction does one thing at a time
      const answer = await takeChange(files, held.get(change.path) ?? null, change);
      answers.push({ answer, path: change.path } as const);
    }

    return answers;
  });
