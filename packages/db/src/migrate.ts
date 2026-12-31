import { databaseUrl } from "./env.ts";
import { migrateDatabase } from "./migrate-database.ts";

const url = databaseUrl();

if (url === undefined) {
  throw new Error("Missing TURSO_DATABASE_URL: copy its line from .env.example into .env");
}

await migrateDatabase(url);

console.log("Migrated the database.");
