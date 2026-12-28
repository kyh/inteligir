import { vaultEngineContract } from "@repo/contract/rpc/vault-contract";
import { implement } from "@orpc/server";

import { NotNowError } from "./not-now-error.ts";
import { RefusalError } from "./refusal-error.ts";
import type { SyncedVault } from "./synced-vault.ts";

interface EngineContext {
  /** The vault, awake. */
  readonly open: () => Promise<SyncedVault>;
}

const DONE = { done: true } as const;

/** The vault's own refusals, as the contract spells them. */
const os = implement(vaultEngineContract)
  .$context<EngineContext>()
  .use(async ({ context, errors, next }) => {
    try {
      return await next({ context: { vault: await context.open() } });
    } catch (error) {
      if (error instanceof NotNowError) {
        throw errors.SERVICE_UNAVAILABLE({ message: error.message });
      }

      if (error instanceof RefusalError) {
        throw errors.UNPROCESSABLE_CONTENT({ message: error.message });
      }

      throw error;
    }
  });

export const engineRouter = {
  owner: {
    obsidian: {
      chooseVault: os.owner.obsidian.chooseVault.handler(async ({ context, input }) => {
        await context.vault.chooseVault(input.vaultId, input.encryptionPassword);

        return DONE;
      }),
      listVaults: os.owner.obsidian.listVaults.handler(async ({ context }) => ({
        vaults: await context.vault.listVaults(),
      })),
      signIn: os.owner.obsidian.signIn.handler(
        async ({ context, input }) =>
          await context.vault.signIn(input.email, input.password, input.code),
      ),
    },
    status: os.owner.status.handler(({ context }) => context.vault.status()),
    sync: {
      downloadAgain: os.owner.sync.downloadAgain.handler(async ({ context }) => {
        await context.vault.downloadAgain();

        return DONE;
      }),
      setMode: os.owner.sync.setMode.handler(async ({ context, input }) => {
        await context.vault.setMode(input.mode);

        return DONE;
      }),
    },
  },
  savePage: os.savePage.handler(async ({ context, input }) => await context.vault.save(input)),
  tools: {
    notes: {
      create: os.tools.notes.create.handler(
        async ({ context, input }) => await context.vault.create(input.path, input.text),
      ),
      delete: os.tools.notes.delete.handler(
        async ({ context, input }) => await context.vault.delete(input.path),
      ),
      edit: os.tools.notes.edit.handler(
        async ({ context, input }) =>
          await context.vault.edit(input.path, input.version, input.edits),
      ),
      list: os.tools.notes.list.handler(
        async ({ context, input }) => await context.vault.list(input.folder, input.limit),
      ),
      move: os.tools.notes.move.handler(
        async ({ context, input }) => await context.vault.move(input.from, input.to),
      ),
      read: os.tools.notes.read.handler(
        async ({ context, input }) => await context.vault.read(input.path, input.from),
      ),
      search: os.tools.notes.search.handler(async ({ context, input }) => ({
        hits: await context.vault.search(input.folder, input.query, input.limit),
      })),
    },
    syncStatus: os.tools.syncStatus.handler(
      async ({ context }) => await context.vault.syncStatus(),
    ),
  },
};
