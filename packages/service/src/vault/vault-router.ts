import { SAVE_PATH } from "@repo/contract/paths";

import { APP_URL } from "../auth/app-url.ts";
import { disconnectAssistant, listAssistants } from "../auth/connected-assistants.ts";
import { CONNECTOR } from "../auth/connector-token.ts";
import { startBookmarkSync } from "../connections/sync-bookmarks.ts";
import { os, requireSession } from "../orpc.ts";
import { saveLink } from "../pages/save-web-page.ts";
import { createAccessKey, deleteAccessKey, listAccessKeys } from "./access-keys.ts";
import { removeVault, vaultEngine } from "./vault.ts";

const { owner } = vaultEngine;

const { assistants, keys, obsidian, overview, remove, savePage, status, sync } =
  os.vault.use(requireSession);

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
    saveUrl: `${APP_URL}${SAVE_PATH}`,
  })),
  remove: remove.handler(async () => {
    await removeVault();

    return DONE;
  }),
  savePage: savePage.handler(async ({ input }) => await saveLink(input)),
  status: status.handler(async () => await owner.status()),
  sync: {
    downloadAgain: sync.downloadAgain.handler(async () => await owner.sync.downloadAgain()),
    setMode: sync.setMode.handler(async ({ input }) => {
      const done = await owner.sync.setMode(input);

      if (input.mode === "two-way") {
        startBookmarkSync();
      }

      return done;
    }),
  },
};
