import { after, before } from "node:test";
import { getDb } from "@repo/db/drizzle-client";
import { databaseUrl, testDatabaseUrl as readTestDatabaseUrl } from "@repo/db/env";
import * as schema from "@repo/db/drizzle-schema";
import * as schemaAuth from "@repo/db/drizzle-schema-auth";
import * as schemaVault from "@repo/db/drizzle-schema-vault";
import { drizzle } from "drizzle-orm/libsql";
import { reset } from "drizzle-seed";

const testDatabaseUrl = readTestDatabaseUrl();

if (testDatabaseUrl === undefined) {
  throw new Error("TEST_TURSO_DATABASE_URL is unset: run the suite through `pnpm test`.");
}

// WARNING: fixtures and better-auth write through the app's connection, so under test it must be the test database.
if (databaseUrl() !== testDatabaseUrl) {
  throw new Error("TURSO_DATABASE_URL must equal TEST_TURSO_DATABASE_URL under test.");
}

/**
 * Call once in a suite that uses the database: the suite starts from empty tables and closes its
 * connections. Its tests share them, since the site's own secret is made once a process. The reset
 * runs on a connection opened from TEST_TURSO_DATABASE_URL itself, so it can empty no other database.
 */
export const startFromEmptyDatabase = () => {
  const testDb = drizzle({ connection: { url: testDatabaseUrl } });

  before(async () => {
    await reset(testDb, { ...schemaAuth, ...schema, ...schemaVault });
  });

  after(() => {
    testDb.$client.close();
    getDb().$client.close();
  });
};
