import postgres from "postgres";
import { postgresUrl } from "../src/env.ts";
import { migrateDatabase } from "../src/migrate-database.ts";
import { SCHEMA } from "../src/own-schema.ts";

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

const reset = async (url: string) => {
  const sql = postgres(url, { connection: { client_min_messages: "warning" }, max: 1 });

  try {
    await sql`drop schema if exists ${sql(SCHEMA)} cascade`;
  } finally {
    await sql.end();
  }

  await migrateDatabase(url);
  const { host, pathname } = new URL(url);
  console.log(`Emptied and migrated ${host}${pathname}`);
};

const url = postgresUrl();

if (url === undefined) {
  console.error("No POSTGRES_URL in the shell, .env.database or .env: run `pnpm bootstrap`.");
  process.exitCode = 1;
} else if (LOOPBACK.has(new URL(url).hostname)) {
  await reset(url);
} else {
  console.error(
    `POSTGRES_URL points at ${new URL(url).host}, not this machine: reset empties only a local Postgres.`,
  );
  process.exitCode = 1;
}
