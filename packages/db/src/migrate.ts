import { databaseUrl } from "./env.ts";
import { migrateDatabases } from "./migrate-database.ts";

if (databaseUrl() === undefined) {
  throw new Error("Missing TURSO_DATABASE_URL: copy its line from .env.example into .env");
}

await migrateDatabases();

console.log("Migrated the database.");
