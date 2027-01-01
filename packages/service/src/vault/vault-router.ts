import { HOOKS_PATH, SAVE_PATH } from "@repo/contract/paths";

import { APP_URL } from "../auth/app-url.ts";
import { disconnectAssistant, listAssistants } from "../auth/connected-assistants.ts";
import { CONNECTOR } from "../auth/connector-token.ts";
import { os, requireSession } from "../orpc.ts";
import { saveLink } from "../pages/save-web-page.ts";
import { createAccessKey, deleteAccessKey, listAccessKeys } from "./access-keys.ts";
import { createNote, readNote, recentNotes, saveNote, searchNotes } from "./notes.ts";
import { sayRefusals } from "./say-refusals.ts";
import { countFiles, removeVault } from "./vault-store.ts";

const { assistants, keys, notes, overview, remove, savePage } = os.vault
  .use(requireSession)
  .use(sayRefusals);

const DONE = { done: true } as const;

export const vaultRouter = {
  assistants: {
    disconnect: assistants.disconnect.handler(async ({ context, input }) => {
      await disconnectAssistant(context.session.user.id, input.id);

      return DONE;
    }),
  },
  keys: {
    create: keys.create.handler(async ({ context, input }) => ({
      key: await createAccessKey(context.session.user.id, input.kind, input.name),
    })),
    delete: keys.delete.handler(async ({ context, input }) => {
      await deleteAccessKey(context.session.user.id, input.id);

      return DONE;
    }),
  },
  notes: {
    create: notes.create.handler(
      async ({ context, input }) =>
        await createNote(context.session.user.id, input.path, input.text),
    ),
    read: notes.read.handler(
      async ({ context, input }) => await readNote(context.session.user.id, input.path, input.from),
    ),
    recent: notes.recent.handler(async ({ context }) => await recentNotes(context.session.user.id)),
    save: notes.save.handler(
      async ({ context, input }) => await saveNote(context.session.user.id, input.path, input),
    ),
    search: notes.search.handler(async ({ context, input }) => ({
      hits: await searchNotes(context.session.user.id, input),
    })),
  },
  overview: overview.handler(async ({ context }) => {
    const { email, id } = context.session.user;

    return {
      account: { email, username: id },
      assistants: await listAssistants(id),
      connectorUrl: CONNECTOR.url,
      files: await countFiles(id),
      hooksUrl: `${APP_URL}${HOOKS_PATH}/`,
      keys: await listAccessKeys(id),
      saveUrl: `${APP_URL}${SAVE_PATH}`,
      siteUrl: APP_URL,
    };
  }),
  remove: remove.handler(async ({ context }) => {
    await removeVault(context.session.user.id);

    return DONE;
  }),
  savePage: savePage.handler(
    async ({ context, input }) => await saveLink(context.session.user.id, input),
  ),
};
