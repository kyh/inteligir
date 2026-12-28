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

/** The engine as a process beside this server, on a folder of its own. */
export const localVaultHost = ({ clientCommand, dir }: { clientCommand?: string; dir: string }) => {
  /** Every engine this server started that hasn't ended: one giving way can overlap the next. */
  const engines = new Set<ReturnType<typeof spawn>>();
  const port = portOf(dir);
  const origin = `http://127.0.0.1:${String(port)}`;

  /** Stops every engine this process started. */
  const stop = async () => {
    await Promise.all(
      [...engines].map(async (engine) => {
        const exited = once(engine, "exit");
        engine.kill("SIGTERM");
        await exited;
      }),
    );
  };

  return {
    async open() {
      const { build, source } = await engineBundle();

      await ensureEngine({
        build,
        origin,
        start: async () => {
          await fs.promises.mkdir(dir, { recursive: true });
          const file = path.join(dir, `engine-${build}.mjs`);
          await fs.promises.writeFile(file, source);

          const engine = spawn(process.execPath, [file], {
            env: {
              NODE_ENV: "production",
              PATH: commandPath(),
              // Unset where there is none: a spawned process gets no key whose value is undefined.
              VAULT_OBSIDIAN_COMMAND: clientCommand,
              ...(await engineEnv({ build, dataDir: path.join(dir, "data"), port })),
            },
            stdio: ["ignore", "inherit", "inherit"],
          });

          engine.unref();
          engines.add(engine);
          engine.once("exit", () => {
            engines.delete(engine);
          });
        },
      });

      return origin;
    },

    async remove() {
      await stop();
      await fs.promises.rm(dir, { force: true, recursive: true });
    },

    stop,
  } satisfies VaultHost & { stop: () => Promise<void> };
};
