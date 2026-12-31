import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

import { user } from "./drizzle-schema-auth.ts";
import { databaseAuthToken, databaseUrl, hasAccounts } from "./env.ts";
import { makeTemplate, makeVaultDatabase } from "./vault-databases.ts";
import { isSlug, templatePlace, vaultPlace } from "./vault-url.ts";

const BUSY_TIMEOUT_MS = 5000;

const AT_ONCE = 10;

const folder = (name: string) => fileURLToPath(new URL(`../migrations/${name}`, import.meta.url));

const connect = (url: string) =>
  drizzle({
    client: createClient({ authToken: databaseAuthToken(), timeout: BUSY_TIMEOUT_MS, url }),
  });

const migrateAt = async (url: string, sets: readonly ("site" | "vault")[]) => {
  const db = connect(url);

  try {
    for (const set of sets) {
      // oxlint-disable-next-line no-await-in-loop -- one set after the other
      await migrate(db, { migrationsFolder: folder(set), migrationsTable: `${set}_migrations` });
    }
  } finally {
    db.$client.close();
  }
};

const everyone = async (url: string) => {
  const db = connect(url);

  try {
    const people = await db.select({ id: user.id }).from(user);

    return people.filter(({ id }) => isSlug(id));
  } finally {
    db.$client.close();
  }
};

const migratePerson = async (userId: string) => {
  const { url } = vaultPlace(userId);

  try {
    await migrateAt(url, ["vault"]);
  } catch {
    // WARNING: someone whose account was only half deleted has no database.
    await makeVaultDatabase(userId);
    await migrateAt(url, ["vault"]);
  }
};

/**
 * Makes the site's tables, or brings them up to date: all in one database for one owner. With
 * accounts, the vault's are in the template and in each person's own database. Each set keeps its own
 * record of what ran, so a database can hold one of them or both.
 */
export const migrateDatabases = async () => {
  const url = databaseUrl();

  if (url === undefined) {
    throw new Error("Missing TURSO_DATABASE_URL");
  }

  if (!hasAccounts()) {
    await migrateAt(url, ["site", "vault"]);

    return;
  }

  await migrateAt(url, ["site"]);

  // WARNING: the template comes first: whoever signs up from here on gets a database that is up to date.
  await makeTemplate();
  await migrateAt(templatePlace().url, ["vault"]);

  const people = await everyone(url);

  for (let from = 0; from < people.length; from += AT_ONCE) {
    // oxlint-disable-next-line no-await-in-loop -- some at a time, or Turso refuses the rest
    await Promise.all(
      people.slice(from, from + AT_ONCE).map(async ({ id }) => {
        await migratePerson(id);
      }),
    );
  }
};
