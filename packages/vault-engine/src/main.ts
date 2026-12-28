import fs from "node:fs";
import path from "node:path";

import { serveEngine } from "./engine-server.ts";
import { readEnv } from "./env.ts";
import { installClient } from "./sync/install-client.ts";
import { createObsidianClient } from "./sync/obsidian-client.ts";
import { SYNC_TIMINGS } from "./sync/sync-supervisor.ts";
import { openSyncedVault } from "./synced-vault.ts";

const env = readEnv();
const { PATH, VAULT_DATA_DIR } = env;

/** Under the minute a client commonly waits for a tool. */
const LEVEL_WAIT_MS = 45_000;

const serve = async () =>
  await serveEngine({
    build: env.VAULT_BUILD,
    idleMs: env.VAULT_IDLE_MS,
    onStopped: () => {
      process.exit(0);
    },
    open: async () => {
      const vaultRoot = path.join(VAULT_DATA_DIR, "vault");
      const configHome = path.join(VAULT_DATA_DIR, "obsidian");

      for (const dir of [VAULT_DATA_DIR, vaultRoot, configHome]) {
        fs.mkdirSync(dir, { mode: 0o700, recursive: true });
      }

      return await openSyncedVault({
        client: createObsidianClient({
          commandPath: PATH,
          configHome,
          obPath:
            env.VAULT_OBSIDIAN_COMMAND ??
            (await installClient({ commandPath: PATH, dataDir: VAULT_DATA_DIR })),
          vaultRoot,
        }),
        commandPath: PATH,
        dataDir: VAULT_DATA_DIR,
        levelWaitMs: LEVEL_WAIT_MS,
        syncTimings: SYNC_TIMINGS,
      });
    },
    port: env.VAULT_PORT,
    token: env.VAULT_TOKEN,
  });

const start = async () => {
  try {
    return await serve();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EADDRINUSE") {
      console.log("[engine] one is running already");
      process.exit(0);
    }

    throw error;
  }
};

const engine = await start();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void engine.stop();
  });
}
