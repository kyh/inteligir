import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

import { serve } from "@hono/node-server";

import { createApp } from "./app.ts";
import { createOwnerAuth } from "./auth/owner-auth.ts";
import { env } from "./env.ts";
import { openSettings } from "./settings.ts";
import { createObsidianClient } from "./sync/obsidian-client.ts";
import { SYNC_TIMINGS } from "./sync/sync-supervisor.ts";
import { createVaultServer } from "./vault-server.ts";

const RECORD_EVERY_MS = 3_600_000;

const { APP_URL, BACKUP_REPO, BACKUP_TOKEN, DATA_DIR, PATH, PORT, SETUP_CODE } = env;

const vaultRoot = path.join(DATA_DIR, "vault");
const clientHome = path.join(DATA_DIR, "obsidian");

for (const dir of [DATA_DIR, vaultRoot, clientHome]) {
  fs.mkdirSync(dir, { mode: 0o700, recursive: true });
}

const settings = openSettings(path.join(DATA_DIR, "settings.db"));

const vault = await createVaultServer({
  backupTarget:
    BACKUP_REPO === undefined ? null : { token: BACKUP_TOKEN ?? null, url: BACKUP_REPO },
  client: createObsidianClient({
    commandPath: PATH,
    configHome: clientHome,
    obPath: fileURLToPath(import.meta.resolve("obsidian-headless")),
    vaultRoot,
  }),
  commandPath: PATH,
  dataDir: DATA_DIR,
  settings,
  syncTimings: SYNC_TIMINGS,
  vaultRoot,
});

const authDatabase = new DatabaseSync(path.join(DATA_DIR, "auth.db"));

const ownerAuth = await createOwnerAuth({
  appUrl: APP_URL,
  database: authDatabase,
  settings,
  setupCode: SETUP_CODE ?? null,
});

const app = createApp({ appUrl: APP_URL, ownerAuth, settings, vault });

const server = serve({ fetch: app.fetch, port: PORT }, () => {
  console.info(`[server] listening on ${APP_URL}`);
});

const recording = setInterval(() => {
  vault.record().catch(() => {
    console.error("[history] the hourly version failed");
  });
}, RECORD_EVERY_MS);

const stop = async () => {
  clearInterval(recording);
  server.close();
  await vault.stop();
  settings.close();
  authDatabase.close();
  process.exit(0);
};

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void stop();
  });
}

await vault.start();
