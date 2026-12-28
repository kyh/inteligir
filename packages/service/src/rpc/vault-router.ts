import { VAULT_SAVE_PATH } from "@repo/contract/paths";

import { createAccessKey, deleteAccessKey, listAccessKeys } from "../access-keys.ts";
import { APP_URL } from "../app-url.ts";
import { disconnectAssistant, listAssistants } from "../auth/connected-assistants.ts";
import { CONNECTOR } from "../auth/oauth-auth.ts";
import { saveLink } from "../vault/save-page.ts";
import { removeVault, vaultEngine } from "../vault/vault.ts";
import { os } from "./orpc.ts";

const { owner } = vaultEngine;
const { assistants, keys, obsidian, overview, remove, status, sync } = os.vault;

const DONE = { done: true } as const;

export const vaultRouter = {
  assistants: {
    disconnect: assistants.disconnect.handler(async ({ input }) => {
      await disconnectAssistant(input.id);

      return DONE;
    }),
  },
  keys: {
    create: keys.create.handler(async ({ input }) => ({
      key: await createAccessKey(input.kind, input.name),
    })),
    delete: keys.delete.handler(async ({ input }) => {
      await deleteAccessKey(input.id);

      return DONE;
    }),
  },
  obsidian: {
    chooseVault: obsidian.chooseVault.handler(
      async ({ input }) => await owner.obsidian.chooseVault(input),
    ),
    listVaults: obsidian.listVaults.handler(async () => await owner.obsidian.listVaults()),
    signIn: obsidian.signIn.handler(async ({ input }) => await owner.obsidian.signIn(input)),
  },
  overview: overview.handler(async () => ({
    assistants: await listAssistants(),
    connectorUrl: CONNECTOR.url,
    keys: await listAccessKeys(),
    saveUrl: `${APP_URL}${VAULT_SAVE_PATH}`,
  })),
  remove: remove.handler(async () => {
    await removeVault();

    return DONE;
  }),
  savePage: os.vault.savePage.handler(async ({ input }) => await saveLink(input)),
  status: status.handler(async () => await owner.status()),
  sync: {
    downloadAgain: sync.downloadAgain.handler(async () => await owner.sync.downloadAgain()),
    setMode: sync.setMode.handler(async ({ input }) => await owner.sync.setMode(input)),
  },
};
