import { randomUUID } from "node:crypto";
import { describe } from "node:test";
import postgres from "postgres";
import { z } from "zod";
import { giveRunDatabases, runDatabasesJson, runsInCi, testPostgresUrl } from "./env.ts";
import { migrateDatabase } from "./migrate-database.ts";
import { dropDatabases, withDatabase } from "./run-databases.ts";

interface TestDatabases {
  /** the server's own `postgres` database, where the run's are made and dropped */
  readonly adminUrl: string;
  /** every database of this run starts with it */
  readonly prefix: string;
  /** migrated once, then only cloned: nothing connects to it after that */
  readonly template: string;
}

const testDatabasesSchema = z.object({
  adminUrl: z.string(),
  prefix: z.string(),
  template: z.string(),
}) satisfies z.ZodType<TestDatabases>;

const IDENTIFIER_MAX = 63;

const testUrl = testPostgresUrl();
const configured = testUrl !== undefined;

if (!configured && runsInCi()) {
  throw new Error("CI must run the database suites: set TEST_POSTGRES_URL.");
}

export const dbSuite = (name: string, suite: () => void) => {
  describe(name, { skip: configured ? false : "TEST_POSTGRES_URL is unset" }, suite);
};

/** The run's databases, which `globalSetup` hands every suite file's process through its env. */
export const runDatabases = () => {
  const raw = runDatabasesJson();

  return raw === undefined ? null : testDatabasesSchema.parse(JSON.parse(raw));
};

export const cloneName = (databases: TestDatabases) =>
  `${databases.prefix}${randomUUID().replaceAll("-", "").slice(0, 12)}`;

const testDatabasesOf = (url: string) => {
  const name = decodeURIComponent(new URL(url).pathname.slice(1));

  if (name === "") {
    throw new Error("TEST_POSTGRES_URL names no database: end it in /<a name of your own>.");
  }

  const prefix = `${name}__${Date.now().toString(36)}${randomUUID().slice(0, 4)}_`;

  if (prefix.length + 12 > IDENTIFIER_MAX) {
    throw new Error(`TEST_POSTGRES_URL's database name "${name}" is too long for its clones.`);
  }

  return {
    adminUrl: withDatabase(url, "postgres"),
    prefix,
    template: `${prefix}template`,
  } satisfies TestDatabases;
};

let dropRun: (() => Promise<void>) | undefined;

/** @public */
export const globalSetup = async () => {
  if (!configured) {
    return;
  }

  const databases = testDatabasesOf(testUrl);
  const admin = postgres(databases.adminUrl, { max: 1 });

  dropRun = async () => {
    await dropDatabases(admin, databases.prefix);
    await admin.end();
  };

  await admin`create database ${admin(databases.template)}`;

  try {
    await migrateDatabase(withDatabase(databases.adminUrl, databases.template));
  } catch (error) {
    await dropRun?.();
    throw error;
  }

  giveRunDatabases(JSON.stringify(databases));
};

/** @public */
export const globalTeardown = async () => {
  await dropRun?.();
};
