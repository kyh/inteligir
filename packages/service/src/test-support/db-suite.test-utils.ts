import { glob, rm } from "node:fs/promises";
import { after, before } from "node:test";
import { templatePlace } from "@repo/db/database-places";
import { getSiteDb } from "@repo/db/drizzle-client";
import { databaseUrl, testDatabaseUrl as readTestDatabaseUrl } from "@repo/db/env";
import * as schemaAuth from "@repo/db/drizzle-schema-auth";
import * as schemaSite from "@repo/db/drizzle-schema-site";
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

const testDatabasePath = testDatabaseUrl.replace(/^file:/u, "");

const removeVaults = async () => {
  const template = templatePlace();

  for await (const path of glob(`${testDatabasePath}-*`)) {
    if (template.kind === "file" && path !== template.path) {
      await rm(path);
    }
  }
};

/**
 * Call once in a suite that uses the database: the suite starts with nobody signed up and closes its
 * connections. Its tests share them, since the site's own secret is made once a process. The reset
 * runs on a connection opened from TEST_TURSO_DATABASE_URL itself, so it can empty no other database.
 */
export const startFromEmptyDatabase = () => {
  const testDb = drizzle({ connection: { url: testDatabaseUrl } });

  before(async () => {
    await removeVaults();
    await reset(testDb, { ...schemaAuth, ...schemaSite });
  });

  after(() => {
    testDb.$client.close();
    getSiteDb().$client.close();
  });
};
