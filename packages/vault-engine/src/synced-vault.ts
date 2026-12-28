import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { promisify } from "node:util";

import { IMAGES_FOLDER } from "@repo/contract/vault/vault-schema";
import type { SavedPage, SyncMode, VaultStatus } from "@repo/contract/vault/vault-schema";

import { diskFile } from "./disk-file.ts";
import { NotNowError } from "./not-now-error.ts";
import { RefusalError } from "./refusal-error.ts";
import { filledNote, findSaved, freeName, normalLink, noteOf } from "./save/saved-page.ts";
import { createDeletionGuard } from "./sync/deletion-guard.ts";
import type { ObsidianClient } from "./sync/obsidian-client.ts";
import { createSyncSupervisor } from "./sync/sync-supervisor.ts";
import type { SyncTimings } from "./sync/sync-supervisor.ts";
import { parseFolderPath, parseNotePath, parseVaultPath } from "./vault/note-path.ts";
import { searchVault } from "./vault/search.ts";
import { createVaultFiles } from "./vault/vault-files.ts";
import type { Replacement } from "./vault/vault-files.ts";

const TEXT_MAX = 200_000;

const LEVEL_POLL_MS = 100;

// oxlint-disable-next-line typescript/strict-void-return -- execFile answers the child it started, which promisify drops
const execute = promisify(execFile);

const createQueue = () => {
  let last: Promise<null> = Promise.resolve(null);

  return async <T>(job: () => Promise<T> | T) => {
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

/**
 * One Obsidian vault on a disk: its files and their sync.
 *
 * It sleeps between uses, and the machine under it can stop at any moment. So `running` is on the
 * disk from before the sync client starts until it has stopped and everything is written. Found at
 * the start, it means the copy may be stale, cut short or missing files, which the client would
 * send to every device as the person's own changes. That copy is dropped and downloaded again.
 */
export const openSyncedVault = async ({
  client,
  dataDir,
  levelWaitMs,
  syncTimings,
}: {
  client: ObsidianClient;
  dataDir: string;
  /** How long a call waits for the copy to be level with Obsidian. */
  levelWaitMs: number;
  syncTimings: SyncTimings;
}) => {
  const vaultRoot = path.join(dataDir, "vault");
  const running = diskFile(path.join(dataDir, "running"));
  const twoWay = diskFile(path.join(dataDir, "two-way"));

  await client.endStrays();
  let trusted = running.read() === null;
  let refilling = false;

  const files = createVaultFiles({ root: vaultRoot, scratch: path.join(dataDir, "scratch") });

  const guard = createDeletionGuard({
    files,
    note: diskFile(path.join(dataDir, "deleted-here.json")),
    root: vaultRoot,
  });

  const inTurn = createQueue();

  // WARNING: two-way needs this marker and the client's own setting: with either lost, the vault only reads.
  const mode = () => {
    const both = twoWay.read() !== null && client.vault()?.mode === "two-way";
    const current: SyncMode = both ? "two-way" : "read-only";

    return current;
  };

  const emptyCopy = () => {
    refilling = true;
    client.forgetSynced();

    for (const name of fs.readdirSync(vaultRoot)) {
      fs.rmSync(path.join(vaultRoot, name), { force: true, recursive: true });
    }
  };

  const prepare = async () => {
    await inTurn(async () => {
      if (!trusted) {
        emptyCopy();
        trusted = true;
      }

      if (client.vault()?.mode !== mode()) {
        await client.setMode(mode());
      }

      // WARNING: the client would delete from every device what went missing here by itself.
      if (mode() === "two-way" && guard.damaged(client.serverFiles())) {
        emptyCopy();
      }

      running.write("");
    });
  };

  const sync = createSyncSupervisor({
    onLevel: () => {
      refilling = false;
    },
    pauseNote: diskFile(path.join(dataDir, "paused")),
    prepare,
    ready: () => client.signedIn() && client.vault() !== null,
    startClient: client.startSync,
    timings: syncTimings,
  });

  const level = async () => {
    const deadline = performance.now() + levelWaitMs;

    while (sync.status().kind === "catching-up" && performance.now() < deadline) {
      // oxlint-disable-next-line no-await-in-loop -- each look waits for the last
      await wait(LEVEL_POLL_MS);
    }

    return sync.status();
  };

  const readable = async () => {
    const { kind } = await level();

    if (kind === "not-set-up") {
      throw new NotNowError(
        "No vault is connected yet. Its owner signs in to Obsidian on the vault page.",
      );
    }

    if (kind === "catching-up") {
      throw new NotNowError("The vault is still catching up with Obsidian. Try again in a minute.");
    }
  };

  const refuseUnlessWritable = () => {
    if (mode() === "read-only") {
      throw new NotNowError(
        "The vault is read-only here. Its owner can turn on two-way sync on the vault page.",
      );
    }

    const { kind } = sync.status();

    if (kind !== "synced") {
      throw new NotNowError(
        kind === "paused"
          ? "Syncing with Obsidian is paused, so nothing can be changed. The owner can see why on the vault page."
          : "The vault is still catching up with Obsidian. Try again in a minute.",
      );
    }
  };

  const change = async <T>(make: () => T) => {
    await readable();

    return await inTurn(() => {
      refuseUnlessWritable();

      return make();
    });
  };

  const putImagesBeside = (notePath: string, page: SavedPage) => {
    for (const { data, name } of page.images) {
      const imagePath = path.posix.join(path.posix.dirname(notePath), IMAGES_FOLDER, name);

      if (!files.exists(imagePath)) {
        files.create(imagePath, Buffer.from(data, "base64"));
      }
    }
  };

  const syncStatus = () => ({
    lastSyncedAt: sync.lastSyncedAt()?.toISOString() ?? null,
    mode: mode(),
    sync: sync.status(),
  });

  return {
    async chooseVault(vaultId: string, encryptionPassword: string) {
      // WARNING: a second vault on this disk would be merged into the first.
      if (client.vault() !== null) {
        throw new RefusalError("A vault is connected already.");
      }

      await client.setUp(vaultId, encryptionPassword);
      await client.setMode("read-only");
      await sync.restart();
    },

    async create(spelled: string, text: string) {
      const notePath = parseNotePath(spelled);

      return await change(() => files.create(notePath, text));
    },

    async delete(spelled: string) {
      const vaultPath = parseVaultPath(spelled);

      return await change(() => {
        files.remove(vaultPath);
        guard.expect(vaultPath);

        return { path: vaultPath };
      });
    },

    async downloadAgain() {
      await sync.stop();

      await inTurn(() => {
        // WARNING: until it is whole again, a stop halfway must leave a copy that gets dropped.
        running.write("");
        emptyCopy();
      });

      await sync.resume();
    },

    async edit(spelled: string, version: string, replacements: readonly Replacement[]) {
      const vaultPath = parseVaultPath(spelled);

      return await change(() => ({
        path: vaultPath,
        version: files.edit(vaultPath, version, replacements),
      }));
    },

    idle: () => sync.status().kind !== "catching-up",

    async list(spelledFolder: string, limit: number) {
      const folder = parseFolderPath(spelledFolder);
      await readable();

      const held = files
        .list()
        .filter((file) => folder === "" || file.path.startsWith(`${folder}/`))
        .toSorted((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());

      return {
        files: held.slice(0, limit).map((file) => ({
          bytes: file.bytes,
          modified: file.modifiedAt.toISOString(),
          path: file.path,
        })),
        total: held.length,
      };
    },

    async listVaults() {
      return await client.listVaults();
    },

    async move(from: string, to: string) {
      const source = parseVaultPath(from);
      const target = parseVaultPath(to);

      return await change(() => {
        const moved = files.move(source, target);
        guard.expect(source);

        return { path: moved };
      });
    },

    async read(spelled: string, from = 0) {
      const vaultPath = parseVaultPath(spelled);
      await readable();
      const { text, version } = files.readText(vaultPath);
      const end = from + TEXT_MAX;

      return {
        next: end < text.length ? end : null,
        path: vaultPath,
        text: text.slice(from, end),
        version,
      };
    },

    async rest() {
      await sync.stop();

      await inTurn(async () => {
        // WARNING: keep the marker on a copy that isn't whole: the client would take its gaps for deletions.
        if (trusted && !(refilling && mode() === "two-way")) {
          await execute("sync");
          running.remove();
        }
      });
    },

    async save(page: SavedPage) {
      const link = normalLink(page.url);

      return await change(() => {
        const held = findSaved(files, link);

        if (held !== null) {
          const { text, version } = files.readText(held);
          const filled = filledNote(text, page);

          if (filled !== null) {
            putImagesBeside(held, page);
            files.edit(held, version, [{ newText: filled, oldText: "" }]);
          }

          return { created: false, path: held };
        }

        const { path: saved } = files.create(freeName(files, page), noteOf(page, link));
        putImagesBeside(saved, page);

        return { created: true, path: saved };
      });
    },

    async search(spelledFolder: string, query: string, limit: number) {
      const folder = parseFolderPath(spelledFolder);
      await readable();

      return searchVault(files, { folder, limit, query });
    },

    async setMode(next: SyncMode) {
      if (client.vault() === null) {
        throw new RefusalError("Connect a vault first.");
      }

      // WARNING: what a download hasn't brought yet would count as deleted here.
      if (next === "two-way" && sync.status().kind !== "synced") {
        throw new NotNowError("Wait until the vault is up to date, then turn on two-way sync.");
      }

      await sync.stop();

      try {
        if (next === "two-way") {
          await client.setMode(next);
          twoWay.write("");
        } else {
          twoWay.remove();
          await client.setMode(next);
        }
      } finally {
        await sync.restart();
      }
    },

    async signIn(email: string, password: string, code: string) {
      const answer = await client.signIn(email, password, code);

      if (answer.kind === "signed-in") {
        await sync.restart();
      }

      return answer;
    },

    status: () =>
      ({
        ...syncStatus(),
        signedIn: client.signedIn(),
        vaultName: client.vault()?.name ?? null,
      }) satisfies VaultStatus,

    async syncStatus() {
      await level();

      return syncStatus();
    },

    wake: sync.restart,
  };
};

export type SyncedVault = Awaited<ReturnType<typeof openSyncedVault>>;
