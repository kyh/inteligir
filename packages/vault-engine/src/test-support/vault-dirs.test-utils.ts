import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { commandPath } from "../env.ts";
import { createHistory } from "../history/history.ts";
import { createObsidianClient } from "../sync/obsidian-client.ts";
import type { ServerFile } from "../sync/obsidian-client.ts";
import type { SyncTimings } from "../sync/sync-supervisor.ts";
import { createVaultFiles } from "../vault/vault-files.ts";

export const COMMAND_PATH = commandPath();

export const FAKE_CLIENT = fileURLToPath(new URL("fake-ob.fixture.ts", import.meta.url));

export const FAST: SyncTimings = {
  firstRetryMs: 20,
  graceMs: 1000,
  lastRetryMs: 40,
  quietMs: 5000,
  staleMs: 60_000,
};

export const LEVEL = [{ print: "Fully synced" }];

type Step =
  | { readonly complain: string }
  | { readonly exit: number }
  | { readonly list: string }
  | { readonly print: string }
  | { readonly remove: string }
  | { readonly text: string; readonly write: string }
  | { readonly waitMs: number };

/** Folders of a suite's own for one vault, gone when it ends. */
export const vaultDirs = () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "vault-suite-"));
  const root = path.join(dataDir, "vault");
  const clientHome = path.join(dataDir, "obsidian");
  const stateFile = path.join(clientHome, "obsidian-headless/sync/vault-1/state.db");
  fs.mkdirSync(root);
  fs.mkdirSync(clientHome);

  // On the way out, not in an `after`, which would run before the suite's own that still use them.
  process.once("exit", () => {
    fs.rmSync(dataDir, { force: true, recursive: true });
  });

  return {
    clientHome,
    dataDir,
    files: createVaultFiles({ root, scratch: path.join(dataDir, "scratch") }),

    has: (vaultPath: string) => fs.existsSync(path.join(root, vaultPath)),

    read: (vaultPath: string) => fs.readFileSync(path.join(root, vaultPath), "utf-8"),

    /** Whether the client still knows what Obsidian's servers held. */
    remembersServer: () => fs.existsSync(stateFile),

    root,

    /** Whether the disk says its sync hasn't stopped cleanly. */
    running: () => fs.existsSync(path.join(dataDir, "running")),

    /** What the client found when it last came to a `list` step. */
    seen: () => JSON.parse(fs.readFileSync(path.join(clientHome, "seen.json"), "utf-8")),

    /** What `ob sync` does each time it starts. */
    script: (steps: readonly Step[]) => {
      fs.writeFileSync(path.join(clientHome, "steps.json"), JSON.stringify(steps));
    },

    /** Leaves the state the client keeps of what Obsidian's servers hold. */
    serverHolds: (held: readonly ServerFile[]) => {
      fs.mkdirSync(path.dirname(stateFile), { recursive: true });
      const state = new DatabaseSync(stateFile);
      state.exec(
        "CREATE TABLE IF NOT EXISTS server_files (path TEXT PRIMARY KEY, data TEXT NOT NULL); DELETE FROM server_files;",
      );

      for (const row of held) {
        state
          .prepare("INSERT INTO server_files (path, data) VALUES (?, ?)")
          .run(row.path, JSON.stringify(row));
      }

      state.close();
    },

    starts: () => {
      const log = path.join(clientHome, "starts.log");

      return fs.existsSync(log) ? fs.readFileSync(log, "utf-8").split("\n").length - 1 : 0;
    },

    write: (vaultPath: string, text: string) => {
      const file = path.join(root, vaultPath);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    },
  };
};

export type VaultDirs = ReturnType<typeof vaultDirs>;

export const historyOf = async ({ dataDir, files, root }: VaultDirs) =>
  await createHistory({
    commandPath: COMMAND_PATH,
    files,
    gitDir: path.join(dataDir, "history.git"),
    root,
  });

export const clientOf = ({ clientHome, root }: VaultDirs) =>
  createObsidianClient({
    commandPath: COMMAND_PATH,
    configHome: clientHome,
    obPath: FAKE_CLIENT,
    vaultRoot: root,
  });
