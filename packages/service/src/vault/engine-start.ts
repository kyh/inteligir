import { createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

import { VaultUnavailableError } from "@repo/contract/rpc/vault-contract";

import { createEngineClient, engineToken } from "./engine-client.ts";
import type { EngineCaller, FetchEngine } from "./engine-client.ts";

export const ENGINE_PORT = 8080;

const HEALTH_MAX_MS = 5000;
const POLL_MS = 200;
const START_MAX_MS = 30_000;

/** Its sync gets time to end, and its history to be backed up. */
const STOP_MAX_MS = 45_000;

/** With no call for this long the engine rests, well inside the time its machine is given. */
const IDLE_MS = 240_000;

/** The engine's source, and its hash, which tells an engine another deployment started. */
export const engineBundle = async () => {
  // Read only when a vault is opened: nothing else on the site needs it.
  const { default: source } = await import("@repo/vault-engine/bundle");

  return { build: createHash("sha256").update(source).digest("hex").slice(0, 16), source };
};

/** The engine reads these and nothing of the site's own. */
export const engineEnv = ({
  accountId,
  build,
  dataDir,
  port,
}: {
  accountId: string;
  build: string;
  dataDir: string;
  port: number;
}) => ({
  VAULT_BUILD: build,
  VAULT_DATA_DIR: dataDir,
  VAULT_IDLE_MS: String(IDLE_MS),
  VAULT_PORT: String(port),
  VAULT_TOKEN: engineToken(accountId),
});

/**
 * Has one engine of this build answer at `origin`. An engine binds its port before it touches the
 * disk, so two calls that both start one leave one running.
 */
export const ensureEngine = async ({
  accountId,
  build,
  fetch: fetchEngine,
  origin,
  start,
}: {
  accountId: string;
  build: string;
  fetch?: FetchEngine;
  origin: string;
  start: () => Promise<void>;
}) => {
  const client = createEngineClient({ fetch: fetchEngine, originOf: () => origin });
  const caller = { accountId, by: "" } satisfies EngineCaller;

  /** The build that answers, or null when nothing does. */
  const answering = async () => {
    try {
      const health = await client.engine.health(undefined, {
        context: caller,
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
      if ((await answering()) === wanted) {
        return;
      }

      await wait(POLL_MS);
    }

    throw new VaultUnavailableError();
  };

  const running = await answering();

  if (running === build) {
    return;
  }

  if (running !== null) {
    await client.engine.stop(undefined, { context: caller });
    await until(null, STOP_MAX_MS);
  }

  await start();
  await until(build, START_MAX_MS);
};
