import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const MIGRATIONS = fileURLToPath(new URL("../migrations", import.meta.url));

/** Makes the tables at `url`, or brings them up to date, in one transaction. */
export const migrateDatabase = async (url: string) => {
  const client = postgres(url, {
    // WARNING: without a lock timeout a migration queues behind a long transaction and blocks every query on that table behind it.
    connection: { client_min_messages: "warning", lock_timeout: 5000 },
    max: 1,
    prepare: false,
  });

  try {
    await migrate(drizzle({ client }), { migrationsFolder: MIGRATIONS });
  } finally {
    await client.end();
  }
};
