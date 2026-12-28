import fs from "node:fs";
import path from "node:path";

import { createBackup } from "./history/backup.ts";
import type { BackupTarget } from "./history/backup.ts";
import { createHistory } from "./history/history.ts";
import { RefusalError } from "./refusal-error.ts";
import { findSaved, freeName, normalLink, noteOf } from "./save/saved-page.ts";
import type { SavedPage } from "./save/saved-page.ts";
import type { Settings } from "./settings.ts";
import { putBackMissing } from "./sync/deletion-guard.ts";
import type { ObsidianClient, SyncMode } from "./sync/obsidian-client.ts";
import { createSyncSupervisor } from "./sync/sync-supervisor.ts";
import type { SyncTimings } from "./sync/sync-supervisor.ts";
import { isTextPath, parseFolderPath, parseNotePath, parseVaultPath } from "./vault/note-path.ts";
import { searchVault } from "./vault/search.ts";
import { createVaultFiles } from "./vault/vault-files.ts";
import type { Replacement } from "./vault/vault-files.ts";

const FROM_OBSIDIAN = { by: null, what: "Changes from Obsidian" };

const NAMED_MAX = 10;

/** One job at a time, in the order asked: a change and the versions around it are one step. */
const createQueue = () => {
  let last: Promise<null> = Promise.resolve(null);

  return async <T>(job: () => Promise<T>) => {
    const before = last;
    const { promise, resolve } = Promise.withResolvers<null>();
    last = promise;
    await before;

    try {
      return await job();
    } finally {
      resolve(null);
    }
  };
};

/** The vault, its history, its backup and its sync, as the one thing every door here opens onto. */
export const createVaultServer = async ({
  backupTarget,
  client,
  commandPath,
  dataDir,
  settings,
  syncTimings,
  vaultRoot,
}: {
  backupTarget: BackupTarget | null;
  client: ObsidianClient;
  commandPath: string;
  dataDir: string;
  settings: Settings;
  syncTimings: SyncTimings;
  vaultRoot: string;
}) => {
  const files = createVaultFiles({ root: vaultRoot, scratch: path.join(dataDir, "scratch") });

  const history = await createHistory({
    commandPath,
    files,
    gitDir: path.join(dataDir, "history.git"),
    root: vaultRoot,
  });

  const backup = createBackup({ history, target: backupTarget });
  const inTurn = createQueue();

  const pushSoon = () => {
    void backup.push();
  };

  const recordFromObsidian = async () => {
    if ((await history.record(FROM_OBSIDIAN)) !== null) {
      pushSoon();
    }
  };

  /** Records what the sync client brought. Only a copy that is level is worth recording. */
  const record = async () => {
    await inTurn(async () => {
      if (sync.status().kind === "synced") {
        await recordFromObsidian();
      }
    });
  };

  const prepare = async () =>
    await inTurn(async () => {
      if (settings.mode() === "read-only") {
        return null;
      }

      const { unknown } = await putBackMissing({
        files,
        history,
        root: vaultRoot,
        serverFiles: client.serverFiles(),
      });

      if (unknown.length === 0) {
        return null;
      }

      const named = unknown.slice(0, NAMED_MAX).join(", ");

      const more =
        unknown.length > NAMED_MAX ? `, and ${String(unknown.length - NAMED_MAX)} more` : "";

      return `Files are missing here that Obsidian still has, and the history doesn't hold them: ${named}${more}. Syncing would delete them from every device. Download the vault again to get them back.`;
    });

  const sync = createSyncSupervisor({
    // At once, and not at the next hourly version: what a first download brought has no other undo.
    onLevel: () => {
      record().catch(() => {
        console.error("[history] the version after syncing failed");
      });
    },
    prepare,
    ready: () => client.signedIn() && client.vault() !== null,
    startClient: client.startSync,
    timings: syncTimings,
  });

  const refuseUnlessWritable = () => {
    if (settings.mode() === "read-only") {
      throw new RefusalError(
        "The vault is read-only here. Its owner can turn on two-way sync on this server's page.",
      );
    }

    const status = sync.status();

    if (status.kind === "synced") {
      return;
    }

    throw new RefusalError(
      status.kind === "catching-up"
        ? "The vault is still catching up with Obsidian. Try again in a minute."
        : "Syncing with Obsidian is stopped, so nothing can be changed. The owner can see why on this server's page.",
    );
  };

  /** What the vault held just before is recorded first, so every change here can be taken back. */
  const change = async <T>(by: string, what: string, make: () => Promise<T> | T) =>
    await inTurn(async () => {
      refuseUnlessWritable();
      await history.record(FROM_OBSIDIAN);

      const made = await make();
      await history.record({ by, what });
      pushSoon();

      return made;
    });

  return {
    backupStatus: () => backup.status(),

    async create(by: string, spelled: string, text: string) {
      const notePath = parseNotePath(spelled);

      return await change(by, `Create ${notePath}`, () => files.create(notePath, text));
    },

    async delete(by: string, spelled: string) {
      const vaultPath = parseVaultPath(spelled);

      await change(by, `Delete ${vaultPath}`, () => {
        files.remove(vaultPath);
      });

      return { path: vaultPath };
    },

    /** Drops this server's copy and takes Obsidian's again. The history keeps what was here. */
    async downloadAgain() {
      await sync.stop();

      await inTurn(async () => {
        await recordFromObsidian();
        client.forgetSynced();

        for (const name of fs.readdirSync(vaultRoot)) {
          fs.rmSync(path.join(vaultRoot, name), { force: true, recursive: true });
        }
      });

      await sync.restart();
    },

    async edit(by: string, spelled: string, version: string, replacements: readonly Replacement[]) {
      const vaultPath = parseVaultPath(spelled);

      return await change(by, `Edit ${vaultPath}`, () => ({
        path: vaultPath,
        version: files.edit(vaultPath, version, replacements),
      }));
    },

    lastSyncedAt: sync.lastSyncedAt,

    list(spelledFolder: string, limit: number) {
      const folder = parseFolderPath(spelledFolder);

      const held = files
        .list()
        .filter((file) => folder === "" || file.path.startsWith(`${folder}/`))
        .toSorted((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());

      return { files: held.slice(0, limit), total: held.length };
    },

    mode: settings.mode,

    async move(by: string, from: string, to: string) {
      const source = parseVaultPath(from);
      const target = parseVaultPath(to);

      return await change(by, `Move ${source} to ${target}`, () => ({
        path: files.move(source, target),
      }));
    },

    read(spelled: string) {
      const vaultPath = parseVaultPath(spelled);

      return { path: vaultPath, ...files.readText(vaultPath) };
    },

    async readVersion(spelled: string, version: string) {
      const vaultPath = parseVaultPath(spelled);

      if (!isTextPath(vaultPath)) {
        throw new RefusalError(
          `"${vaultPath}" isn't text, so its versions can be restored but not read.`,
        );
      }

      const bytes = await history.bytesAt(version, vaultPath);

      return { path: vaultPath, text: bytes.toString("utf-8"), version };
    },

    resume: async () => {
      await sync.restart();
    },

    record,

    async restore(by: string, spelled: string, version: string) {
      const vaultPath = parseVaultPath(spelled);
      const bytes = await history.bytesAt(version, vaultPath);

      await change(by, `Restore ${vaultPath} from ${version}`, () => {
        files.put(vaultPath, bytes);
      });

      return { path: vaultPath };
    },

    async restoreEverything(by: string, version: string) {
      return await change(by, `Restore the vault from ${version}`, async () => {
        const { removed, restored } = await history.stepsTo(version);

        for (const vaultPath of restored) {
          files.put(vaultPath, await history.bytesAt(version, vaultPath));
        }

        for (const vaultPath of removed) {
          files.remove(vaultPath);
        }

        return { removed: removed.length, restored: restored.length };
      });
    },

    /** Writes a page into the bookmarks folder, or answers the note that already holds its link. */
    async save(by: string, page: SavedPage) {
      const link = normalLink(page.url);

      return await change(by, `Save ${link}`, () => {
        const held = findSaved(files, link);

        if (held !== null) {
          return { created: false, path: held };
        }

        const { path: saved } = files.create(freeName(files, page), noteOf(page, link));

        return { created: true, path: saved };
      });
    },

    search: (spelledFolder: string, query: string, limit: number) =>
      searchVault(files, { folder: parseFolderPath(spelledFolder), limit, query }),

    async setMode(mode: SyncMode) {
      await sync.stop();

      try {
        await client.setMode(mode);
        settings.setMode(mode);
      } finally {
        await sync.restart();
      }
    },

    setup: {
      /** One server holds one vault: a second one on this disk would be merged into the first. */
      async chooseVault(vaultId: string, encryptionPassword: string) {
        if (client.vault() !== null) {
          throw new RefusalError("This server already holds a vault.");
        }

        await client.setUp(vaultId, encryptionPassword);
        await client.setMode(settings.mode());
        await sync.restart();
      },

      listVaults: async () => await client.listVaults(),

      async signIn(email: string, password: string, code: string) {
        const answer = await client.signIn(email, password, code);

        if (answer.kind === "signed-in") {
          await sync.restart();
        }

        return answer;
      },

      signedIn: client.signedIn,

      vaultName: () => client.vault()?.name ?? null,
    },

    async start() {
      await backup.resume();
      await sync.restart();
    },

    async stop() {
      const level = sync.status().kind === "synced";
      await sync.stop();

      if (level) {
        await inTurn(recordFromObsidian);
      }

      await backup.push();
    },

    syncStatus: () => sync.status(),

    async versions(spelled: string | null, limit: number) {
      return await history.versions(spelled === null ? null : parseVaultPath(spelled), limit);
    },
  };
};

export type VaultServer = Awaited<ReturnType<typeof createVaultServer>>;
