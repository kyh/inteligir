import { createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

import { VaultUnavailableError } from "@repo/contract/vault/owner-contract";

import { createEngineClient, engineToken } from "./engine-client.ts";
import type { FetchEngine } from "./engine-client.ts";

export const ENGINE_PORT = 8080;

const HEALTH_MAX_MS = 5000;
const POLL_MS = 200;
const START_MAX_MS = 30_000;

const STOP_MAX_MS = 45_000;

const IDLE_MS = 240_000;

/** The engine's source, and its hash, which tells an engine another deployment started. */
export const engineBundle = async () => {
  const { default: source } = await import("@repo/vault-engine/bundle");

  return { build: createHash("sha256").update(source).digest("hex").slice(0, 16), source };
};

/** The engine reads these and nothing of the site's own. */
export const engineEnv = async ({
  build,
  dataDir,
  port,
}: {
  build: string;
  dataDir: string;
  port: number;
}) => ({
  VAULT_BUILD: build,
  VAULT_DATA_DIR: dataDir,
  VAULT_IDLE_MS: String(IDLE_MS),
  VAULT_PORT: String(port),
  VAULT_TOKEN: await engineToken(),
});

/**
 * Has one engine of this build answer at `origin`. An engine binds its port before it touches the
 * disk, so two calls that both start one leave one running.
 */
export const ensureEngine = async ({
  build,
  fetch: fetchEngine,
  origin,
  start,
}: {
  build: string;
  fetch?: FetchEngine;
  origin: string;
  start: () => Promise<void>;
}) => {
  const client = createEngineClient({ fetch: fetchEngine, originOf: () => origin });

  const answering = async () => {
    try {
      const health = await client.engine.health(undefined, {
        signal: AbortSignal.timeout(HEALTH_MAX_MS),
      });

      return health.build;
    } catch {
      return null;
    }
  };

  const until = async (wanted: string | null, maxMs: number) => {
    const deadline = performance.now() + maxMs;

    while (performance.now() < deadline) {
      // oxlint-disable-next-line no-await-in-loop -- each try waits for the last
      if ((await answering()) === wanted) {
        return;
      }

      // oxlint-disable-next-line no-await-in-loop -- each try waits for the last
      await wait(POLL_MS);
    }

    throw new VaultUnavailableError();
  };

  const running = await answering();

  if (running === build) {
    return;
  }

  if (running !== null) {
    await client.engine.stop();
    await until(null, STOP_MAX_MS);
  }

  await start();
  await until(build, START_MAX_MS);
};
