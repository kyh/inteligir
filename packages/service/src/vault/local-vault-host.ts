import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";

import { commandPath } from "../env.ts";
import { engineBundle, engineEnv, ensureEngine } from "./engine-start.ts";
import type { VaultHost } from "./vault-host.ts";

const PORTS_FROM = 21_000;
const PORTS = 10_000;

/** The same port each time, so a server started again finds the engine the last one left. */
const portOf = (folder: string) =>
  PORTS_FROM + (createHash("sha256").update(folder).digest().readUInt32BE() % PORTS);

/** Each account's engine as a process beside this server, on a folder of `dir`. */
export const localVaultHost = ({ clientCommand, dir }: { clientCommand?: string; dir: string }) => {
  /** Every engine this server started that hasn't ended: one giving way can overlap the next. */
  const engines = new Map<ReturnType<typeof spawn>, string>();

  const stop = async (accountId: string) => {
    const running = [...engines].flatMap(([engine, id]) => (id === accountId ? [engine] : []));

    await Promise.all(
      running.map(async (engine) => {
        const exited = once(engine, "exit");
        engine.kill("SIGTERM");
        await exited;
      }),
    );
  };

  return {
    async open(accountId) {
      const folder = path.join(dir, accountId);
      const port = portOf(folder);
      const origin = `http://127.0.0.1:${String(port)}`;
      const { build, source } = await engineBundle();

      await ensureEngine({
        accountId,
        build,
        origin,
        start: async () => {
          await fs.promises.mkdir(folder, { recursive: true });
          const file = path.join(folder, `engine-${build}.mjs`);
          await fs.promises.writeFile(file, source);

          const engine = spawn(process.execPath, [file], {
            env: {
              NODE_ENV: "production",
              PATH: commandPath(),
              // Unset where there is none: a spawned process gets no key whose value is undefined.
              VAULT_OBSIDIAN_COMMAND: clientCommand,
              ...engineEnv({ accountId, build, dataDir: path.join(folder, "data"), port }),
            },
            stdio: ["ignore", "inherit", "inherit"],
          });

          engine.unref();

          engines.set(engine, accountId);
          engine.once("exit", () => {
            engines.delete(engine);
          });
        },
      });

      return origin;
    },

    async remove(accountId) {
      await stop(accountId);
      await fs.promises.rm(path.join(dir, accountId), { force: true, recursive: true });
    },

    /** Stops every engine this process started. */
    async stopAll() {
      await Promise.all([...new Set(engines.values())].map(stop));
    },
  } satisfies VaultHost & { stopAll: () => Promise<void> };
};
