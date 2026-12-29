import postgres from "postgres";

import { testPostgresUrl } from "./env.ts";
import { migrateDatabase } from "./migrate-database.ts";

const createWhenMissing = async (url: string) => {
  const maintenanceUrl = new URL(url);
  const database = decodeURIComponent(maintenanceUrl.pathname.slice(1));

  maintenanceUrl.pathname = "/postgres";

  const sql = postgres(maintenanceUrl.toString(), { max: 1 });

  try {
    const existing = await sql`select 1 from pg_database where datname = ${database}`;

    if (existing.length === 0) {
      await sql`create database ${sql(database)}`;
      console.log(`Created test database "${database}".`);
    }
  } finally {
    await sql.end();
  }
};

const url = testPostgresUrl();

if (url === undefined) {
  console.log("TEST_POSTGRES_URL is unset: no test database to migrate.");
} else {
  await createWhenMissing(url);
  await migrateDatabase(url);
  console.log("Migrated the test database.");
}
