import path from "node:path";

import { z } from "zod";

const envSchema = z.object({
  PATH: z.string(),
  /** Names this code, so the service can tell an engine an earlier deployment started. */
  VAULT_BUILD: z.string(),
  VAULT_DATA_DIR: z.string().transform((dir) => path.resolve(dir)),
  VAULT_IDLE_MS: z.coerce.number().int().positive(),
  /** A command to use as Obsidian's client. Unset, it is installed from npm. */
  VAULT_OBSIDIAN_COMMAND: z.string().optional(),
  VAULT_PORT: z.coerce.number().int().positive(),
  VAULT_TOKEN: z.string().min(32),
});

/** Read when the engine starts, so a suite can take `commandPath` alone. */
export const readEnv = () => envSchema.parse(process.env);

/** Where `git`, `npm` and `ps` are. */
export const commandPath = () => z.string().parse(process.env.PATH);
