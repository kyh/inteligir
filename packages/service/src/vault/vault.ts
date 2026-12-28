import path from "node:path";

import { VaultUnavailableError } from "@repo/contract/rpc/vault-contract";
import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { vault, vaultSaveKey } from "@repo/db/vault-schema";
import { eq, isNull } from "drizzle-orm";

import { env, onVercel, vercelEnv } from "../env.ts";
import { createEngineClient } from "./engine-client.ts";
import { localVaultHost } from "./local-vault-host.ts";
import type { VaultHost } from "./vault-host.ts";
import { vercelVaultHost } from "./vercel-vault-host.ts";

const LOCAL = onVercel()
  ? null
  : localVaultHost({ clientCommand: env.VAULT_CLIENT_COMMAND, dir: path.resolve(env.VAULT_DIR) });

const HOST: VaultHost = LOCAL ?? vercelVaultHost({ space: vercelEnv() ?? "production" });

/** Stops the engines this server started beside it. */
export const stopLocalVaults = async () => {
  await LOCAL?.stopAll();
};

/** Whether the account keeps a vault here. Asks nothing of the database while vaults are off. */
export const keepsVault = async (accountId: string) => {
  if (!env.VAULT_ENABLED) {
    return false;
  }

  const [row] = await db
    .select({ accountId: vault.accountId })
    .from(vault)
    .where(eq(vault.accountId, accountId))
    .limit(1);

  return row !== undefined;
};

/** Each account's engine, found or started by the call itself. */
export const vaultEngine = createEngineClient({
  originOf: async (accountId) => {
    if (!(await keepsVault(accountId))) {
      throw new VaultUnavailableError({ message: "This account keeps no vault here." });
    }

    return await HOST.open(accountId);
  },
});

export const turnOnVault = async (accountId: string) => {
  await db.insert(vault).values({ accountId }).onConflictDoNothing();
};

/** The disk goes first: while the row stands, a removal that failed is tried again. */
export const removeVault = async (accountId: string) => {
  await HOST.remove(accountId);
  await db.delete(vaultSaveKey).where(eq(vaultSaveKey.accountId, accountId));
  await db.delete(vault).where(eq(vault.accountId, accountId));
};

/** Removes the vaults of deleted accounts. */
export const removeOrphanVaults = async () => {
  if (!env.VAULT_ENABLED) {
    return 0;
  }

  const orphans = await db
    .select({ accountId: vault.accountId })
    .from(vault)
    .leftJoin(user, eq(user.id, vault.accountId))
    .where(isNull(user.id));

  for (const { accountId } of orphans) {
    await removeVault(accountId);
  }

  return orphans.length;
};

/** Wakes every vault, which records and backs up what changed in Obsidian since the last time. */
export const refreshVaults = async () => {
  if (!env.VAULT_ENABLED) {
    return 0;
  }

  const kept = await db.select({ accountId: vault.accountId }).from(vault);

  const asked = await Promise.allSettled(
    kept.map(
      async ({ accountId }) =>
        await vaultEngine.tools.syncStatus(undefined, { context: { accountId, by: "" } }),
    ),
  );

  const failed = asked.filter(({ status }) => status === "rejected").length;

  if (failed > 0) {
    throw new Error(`${String(failed)} of ${String(kept.length)} vaults could not be woken.`);
  }

  return kept.length;
};
