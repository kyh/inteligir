import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { z } from "zod";

import type { CommandEnv } from "./env.ts";

const heldSchema = z.object({
  bearer: z.string().min(1),
  email: z.string(),
  site: z.url(),
});

export type Held = z.infer<typeof heldSchema>;

export const credentialsPath = (env: CommandEnv) =>
  path.join(
    env.XDG_CONFIG_HOME ?? path.join(homedir(), ".config"),
    "inteligir",
    "credentials.json",
  );

export const readHeld = async (file: string) => {
  let text = "";

  try {
    text = await readFile(file, "utf-8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }

    throw error;
  }

  try {
    const parsed = heldSchema.safeParse(JSON.parse(text));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

export const writeHeld = async (file: string, held: Held) => {
  await mkdir(path.dirname(file), { mode: 0o700, recursive: true });
  await writeFile(file, `${JSON.stringify(held, null, 2)}\n`, { mode: 0o600 });
};

export const forgetHeld = async (file: string) => {
  await rm(file, { force: true });
};
