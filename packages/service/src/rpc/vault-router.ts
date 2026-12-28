import { VAULT_SAVE_PATH } from "@repo/contract/rpc/v1-contract";
import { VaultUnavailableError } from "@repo/contract/rpc/vault-contract";

import { APP_URL } from "../app-url.ts";
import { VAULT_RESOURCE } from "../auth/oauth-auth.ts";
import { env } from "../env.ts";
import { createSaveKey, deleteSaveKey, listSaveKeys } from "../vault/save-keys.ts";
import { keepsVault, removeVault, turnOnVault, vaultEngine } from "../vault/vault.ts";
import { os } from "./orpc.ts";

const { owner } = vaultEngine;

const DONE = { done: true } as const;

const vaultOs = os.vault.use(async ({ context, next }) => {
  if (!env.VAULT_ENABLED) {
    throw new VaultUnavailableError({ message: "This site keeps no vaults." });
  }

  const { accountId } = context.principal;

  return await next({ context: { accountId, engine: { context: { accountId, by: "" } } } });
});

export const vaultRouter = {
  backup: {
    clear: vaultOs.backup.clear.handler(
      async ({ context }) => await owner.backup.clear(undefined, context.engine),
    ),
    set: vaultOs.backup.set.handler(
      async ({ context, input }) => await owner.backup.set(input, context.engine),
    ),
  },
  obsidian: {
    chooseVault: vaultOs.obsidian.chooseVault.handler(
      async ({ context, input }) => await owner.obsidian.chooseVault(input, context.engine),
    ),
    listVaults: vaultOs.obsidian.listVaults.handler(
      async ({ context }) => await owner.obsidian.listVaults(undefined, context.engine),
    ),
    signIn: vaultOs.obsidian.signIn.handler(
      async ({ context, input }) => await owner.obsidian.signIn(input, context.engine),
    ),
  },
  overview: vaultOs.overview.handler(async ({ context }) =>
    (await keepsVault(context.accountId))
      ? {
          connectorUrl: VAULT_RESOURCE.url,
          kind: "on" as const,
          saveKeys: await listSaveKeys(context.accountId),
          saveUrl: `${APP_URL}${VAULT_SAVE_PATH}`,
        }
      : { kind: "off" as const },
  ),
  remove: vaultOs.remove.handler(async ({ context }) => {
    await removeVault(context.accountId);

    return DONE;
  }),
  saveKeys: {
    create: vaultOs.saveKeys.create.handler(async ({ context, input }) => ({
      key: await createSaveKey(context.accountId, input.name),
    })),
    delete: vaultOs.saveKeys.delete.handler(async ({ context, errors, input }) => {
      if (!(await deleteSaveKey(context.accountId, input.id))) {
        throw errors.NOT_FOUND();
      }

      return DONE;
    }),
  },
  status: vaultOs.status.handler(
    async ({ context }) => await owner.status(undefined, context.engine),
  ),
  sync: {
    downloadAgain: vaultOs.sync.downloadAgain.handler(
      async ({ context }) => await owner.sync.downloadAgain(undefined, context.engine),
    ),
    resume: vaultOs.sync.resume.handler(
      async ({ context }) => await owner.sync.resume(undefined, context.engine),
    ),
    setMode: vaultOs.sync.setMode.handler(
      async ({ context, input }) => await owner.sync.setMode(input, context.engine),
    ),
  },
  turnOn: vaultOs.turnOn.handler(async ({ context }) => {
    await turnOnVault(context.accountId);

    return DONE;
  }),
};
