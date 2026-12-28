import { createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

import { Drive } from "@vercel/drives";
import { APIError, Sandbox } from "@vercel/sandbox";

import { errorFields } from "../log.ts";
import type { FetchEngine } from "./engine-client.ts";
import { ENGINE_PORT, engineBundle, engineEnv, ensureEngine } from "./engine-start.ts";
import type { VaultHost } from "./vault-host.ts";

const DATA_DIR = "/data";
const IMAGE = "vercel/sandbox/node:26";

/** The disk and the functions that call it are in one region, which vercel.json names too. */
const REGION = "iad1";

/** Obsidian, npm for its client, and GitHub for the client's native part and the backup. */
const NETWORK = {
  allow: [
    "obsidian.md",
    "*.obsidian.md",
    "registry.npmjs.org",
    "github.com",
    "*.githubusercontent.com",
  ],
};

/** A machine left alone stops by itself after this, and is billed until then. */
const TIMEOUT_MS = 360_000;

/** Longer than a function runs, so a machine never stops under a call. */
const LEFT_AT_LEAST_MS = 300_000;

const TAKEN_TRIES = 20;
const TAKEN_WAIT_MS = 500;

/** Of two calls that both make the sandbox, one holds the Drive, and the other then finds it made. */
const onceMade = async <T>(find: () => Promise<T>) => {
  for (let tries = 1; ; tries += 1) {
    try {
      return await find();
    } catch (error) {
      if (!(error instanceof APIError && error.response.status === 409) || tries === TAKEN_TRIES) {
        throw error;
      }

      await wait(TAKEN_WAIT_MS);
    }
  }
};

interface VercelAccess {
  readonly fetch: typeof fetch;
  readonly projectId: string;
  readonly teamId: string;
  readonly token: string;
}

/**
 * Each account's vault in a Vercel Sandbox of its own, with its files on a Drive. The sandbox sleeps
 * between uses and may be replaced; the Drive stays. Inside a deployment the SDK signs itself in, so
 * `access` is only for a run from elsewhere.
 */
export const vercelVaultHost = ({
  access,
  fetch: fetchEngine,
  space,
}: {
  access?: VercelAccess;
  fetch?: FetchEngine;
  /** Keeps a preview's vaults apart from production's. */
  space: string;
}): VaultHost => {
  const nameOf = (accountId: string) =>
    `vault-${space}-${createHash("sha256").update(accountId).digest("hex").slice(0, 24)}`;

  return {
    async open(accountId) {
      const name = nameOf(accountId);
      const { build, source } = await engineBundle();
      const drive = await Drive.getOrCreate({ ...access, name, region: REGION });

      const sandbox = await onceMade(
        async () =>
          await Sandbox.getOrCreate({
            ...access,
            image: IMAGE,
            keepLastSnapshots: { count: 1 },
            mounts: { [DATA_DIR]: drive },
            name,
            networkPolicy: NETWORK,
            ports: [ENGINE_PORT],
            region: REGION,
            resources: { vcpus: 1 },
            resume: true,
            timeout: TIMEOUT_MS,
          }),
      );

      const origin = sandbox.domain(ENGINE_PORT);

      await ensureEngine({
        accountId,
        build,
        fetch: fetchEngine,
        origin,
        start: async () => {
          const file = `engine-${build}.mjs`;
          await sandbox.writeFiles([{ content: source, path: file }]);

          await sandbox.runCommand({
            args: [file],
            cmd: "node",
            detached: true,
            env: engineEnv({ accountId, build, dataDir: DATA_DIR, port: ENGINE_PORT }),
          });
        },
      });

      const left = (sandbox.expiresAt?.getTime() ?? 0) - Date.now();

      if (left < LEFT_AT_LEAST_MS) {
        try {
          await sandbox.extendTimeout(TIMEOUT_MS - Math.max(left, 0));
        } catch (error) {
          // Refused once a sandbox has run for its plan's longest. It then stops, and starts afresh.
          console.warn({ event: "vault-extend-failed", ...errorFields(error) });
        }
      }

      return origin;
    },

    async remove(accountId) {
      const name = nameOf(accountId);

      for await (const sandbox of await Sandbox.list({
        ...access,
        namePrefix: name,
        sortBy: "name",
      })) {
        const held = await Sandbox.get({ ...access, name: sandbox.name, resume: false });
        await held.delete();
      }

      for await (const drive of await Drive.list({ ...access, namePrefix: name, sortBy: "name" })) {
        await drive.delete();
      }
    },
  };
};
