import { fileURLToPath } from "node:url";

const FILES = {
  site: "drizzle-schema-{auth,site}.ts",
  vault: "drizzle-schema-vault.ts",
};

/** The two kinds of database: the site's own, and one for each person's vault. */
export type DatabaseKind = keyof typeof FILES;

/** The files that declare the tables of one kind of database, as a glob. */
export const schemaFiles = (kind: DatabaseKind) =>
  fileURLToPath(new URL(FILES[kind], import.meta.url));
