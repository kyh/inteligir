import type { DeviceChange, VaultFile } from "@repo/contract/vault/device-contract";
import { isTextPath, isVaultPath } from "@repo/contract/vault/vault-path";
import { getVaultDb } from "@repo/db/drizzle-client";
import { vaultFile } from "@repo/db/drizzle-schema-vault";
import { asc, eq, gt, inArray } from "drizzle-orm";

import { RefusalError } from "./refusal-error.ts";
import { canKeep, changeVault, hashOf, vaultRevision } from "./vault-store.ts";
import type { VaultChanges } from "./vault-store.ts";

const CHANGES_AT_ONCE = 2000;

// WARNING: Vercel lets one answer carry 4.5 MB, and an image grows by a third on the way.
const READ_BYTES_MAX = 2_500_000;

export const changesSince = async (userId: string, after: number) => {
  const rows = await getVaultDb(userId)
    .select({ hash: vaultFile.hash, path: vaultFile.path, revision: vaultFile.revision })
    .from(vaultFile)
    .where(gt(vaultFile.revision, after))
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
  const [file] = await getVaultDb(userId)
    .select({ data: vaultFile.data, hash: vaultFile.hash, text: vaultFile.text })
    .from(vaultFile)
    .where(eq(vaultFile.path, path));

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
  const sizes = await getVaultDb(userId)
    .select({ bytes: vaultFile.bytes, path: vaultFile.path })
    .from(vaultFile)
    .where(inArray(vaultFile.path, [...paths]));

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

type HeldFile = Awaited<ReturnType<VaultChanges["named"]>>[number];

const takeChange = (
  files: VaultChanges,
  held: Map<string, HeldFile>,
  { base, modified, path, text }: DeviceChange,
) => {
  if (!isVaultPath(path) || !isTextPath(path) || (text !== null && !canKeep(text))) {
    return "refused";
  }

  const name = path.toLowerCase();
  const namesake = held.get(name);
  const holds = namesake?.path === path ? namesake.hash : null;

  if ((text === null ? null : hashOf(text)) === holds) {
    return "kept";
  }

  if (holds !== base) {
    return "behind";
  }

  if (text === null) {
    files.remove(path);
    held.delete(name);

    return "kept";
  }

  if (holds === null && namesake !== undefined) {
    return "refused";
  }

  held.set(name, { hash: files.putText(path, text, new Date(modified)), path });

  return "kept";
};

/** Takes each file whose version here is the one the device changed, and no other. */
export const takeChanges = async (userId: string, changes: readonly DeviceChange[]) =>
  await changeVault(userId, async (files) => {
    const rows = await files.named(changes.map(({ path }) => path));
    const held = new Map(rows.map((file) => [file.path.toLowerCase(), file]));

    return changes.map(
      (change) => ({ answer: takeChange(files, held, change), path: change.path }) as const,
    );
  });
