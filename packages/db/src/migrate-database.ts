import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

import { databaseAuthToken } from "./env.ts";

const BUSY_TIMEOUT_MS = 5000;

const folder = (name: string) => fileURLToPath(new URL(`../migrations/${name}`, import.meta.url));

/**
 * Makes the tables at `url`, or brings them up to date: the site's, then the vault's. Each set keeps
 * its own record of what ran, so a database can hold one of them or both.
 */
export const migrateDatabase = async (url: string) => {
  const client = createClient({ authToken: databaseAuthToken(), timeout: BUSY_TIMEOUT_MS, url });
  const db = drizzle({ client });

  try {
    await migrate(db, { migrationsFolder: folder("site"), migrationsTable: "site_migrations" });
    await migrate(db, { migrationsFolder: folder("vault"), migrationsTable: "vault_migrations" });
  } finally {
    client.close();
  }
};
