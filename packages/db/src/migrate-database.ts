import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

import { directPostgresUrl } from "./env.ts";
import { SCHEMA } from "./own-schema.ts";

const MIGRATIONS = fileURLToPath(new URL("../migrations", import.meta.url));

/** Makes the tables, or brings them up to date, in one transaction. */
export const migrateDatabase = async (url = directPostgresUrl()) => {
  if (url === undefined) {
    throw new Error("No database: set POSTGRES_URL or DATABASE_URL.");
  }

  const client = postgres(url, {
    connection: { client_min_messages: "warning" },
    max: 1,
    prepare: false,
  });

  try {
    await migrate(drizzle({ client }), { migrationsFolder: MIGRATIONS, migrationsSchema: SCHEMA });
  } finally {
    await client.end();
  }
};
