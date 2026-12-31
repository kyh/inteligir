import { fileURLToPath } from "node:url";

const SETS = {
  site: ["drizzle-schema-auth", "drizzle-schema"],
  vault: ["drizzle-schema-vault"],
};

/** The site's own tables, or those of one person's vault. */
export type TableSet = keyof typeof SETS;

/** A glob for the files that declare `sets`. */
export const schemaFiles = (sets: readonly TableSet[]) =>
  fileURLToPath(new URL(`@(${sets.flatMap((set) => SETS[set]).join("|")}).ts`, import.meta.url));
