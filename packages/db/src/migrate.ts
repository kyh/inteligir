import { directPostgresUrl } from "./env.ts";
import { migrateDatabase } from "./migrate-database.ts";

const url = directPostgresUrl();

if (url === undefined) {
  throw new Error("Missing POSTGRES_URL");
}

await migrateDatabase(url);

console.log("Migrated the database.");
