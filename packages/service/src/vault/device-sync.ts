import { PART_MAX_BYTES } from "@repo/contract/vault/device-contract";
import type { DeviceChange, VaultFile } from "@repo/contract/vault/device-contract";
import { isTextPath, isVaultPath } from "@repo/contract/vault/vault-path";
import { getVaultDb } from "@repo/db/drizzle-client";
import { vaultFile } from "@repo/db/drizzle-schema-vault";
import { asc, eq, gt, inArray } from "drizzle-orm";

import { readPart } from "./attachments.ts";
import { hashOf } from "./content-hash.ts";
import { RefusalError } from "./refusal-error.ts";
import { canKeep, changeVault, vaultRevision } from "./vault-store.ts";
import type { VaultChanges } from "./vault-store.ts";

const CHANGES_AT_ONCE = 2000;

// WARNING: Vercel lets one answer carry 4.5 MB, and an attachment grows by a third on the way.
const READ_BYTES_MAX = PART_MAX_BYTES;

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
    .select({ bytes: vaultFile.bytes, hash: vaultFile.hash, text: vaultFile.text })
    .from(vaultFile)
    .where(eq(vaultFile.path, path));

  if (file === undefined || file.hash === null) {
    return { kind: "deleted", path } satisfies VaultFile;
  }

  const { bytes, hash, text } = file;

  if (text !== null) {
    return { hash, kind: "text", path, text } satisfies VaultFile;
  }

  const first = await readPart(userId, { from: 0, hash, path });

  // WARNING: a file that changed between the two reads is left out, and the device hears of it again.
  return first === null
    ? null
    : ({
        bytes,
        data: first.toString("base64"),
        hash,
        kind: "attachment",
        path,
      } satisfies VaultFile);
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
    room -= Math.min(bytesOf.get(path) ?? 0, PART_MAX_BYTES);

    if (room < 0 && fitting.length > 0) {
      break;
    }

    fitting.push(path);
  }

  const files = await Promise.all(fitting.map(async (path) => await fileAt(userId, path)));

  return files.filter((file) => file !== null);
};

type HeldFile = Awaited<ReturnType<VaultChanges["named"]>>[number];

const hashIn = (change: DeviceChange) => {
  if ("hash" in change) {
    return change.hash;
  }

  return change.text === null ? null : hashOf(change.text);
};

const canTake = (change: DeviceChange) => {
  if (!isVaultPath(change.path)) {
    return false;
  }

  if ("hash" in change) {
    return !isTextPath(change.path);
  }

  // WARNING: a device deletes its attachments as it does its notes: with no text.
  return change.text === null || (isTextPath(change.path) && canKeep(change.text));
};

const takeChange = (
  files: VaultChanges,
  { arrived, held }: { arrived: ReadonlySet<string>; held: Map<string, HeldFile> },
  change: DeviceChange,
) => {
  if (!canTake(change)) {
    return "refused";
  }

  const { base, path } = change;
  const hash = hashIn(change);
  const name = path.toLowerCase();
  const namesake = held.get(name);
  const holds = namesake?.path === path ? namesake.hash : null;

  if (hash === holds) {
    return "kept";
  }

  if (holds !== base) {
    return "behind";
  }

  if (hash === null) {
    files.remove(path);
    held.delete(name);

    return "kept";
  }

  if (holds === null && namesake !== undefined) {
    return "refused";
  }

  const modified = new Date(change.modified);

  if ("hash" in change) {
    if (!arrived.has(hash)) {
      return "wanted";
    }

    files.putAttachment(path, change, modified);
  } else {
    files.putText(path, change.text ?? "", modified);
  }

  held.set(name, { hash, path });

  return "kept";
};

/** Takes each file whose version here is the one the device changed, and no other. */
export const takeChanges = async (userId: string, changes: readonly DeviceChange[]) =>
  await changeVault(userId, async (files) => {
    const rows = await files.named(changes.map(({ path }) => path));
    const held = new Map(rows.map((file) => [file.path.toLowerCase(), file]));
    const arrived = await files.arrived(changes.filter((change) => "hash" in change));

    return changes.map(
      (change) =>
        ({ answer: takeChange(files, { arrived, held }, change), path: change.path }) as const,
    );
  });
