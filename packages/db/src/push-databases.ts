import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import { user } from "./drizzle-schema-auth.ts";
import { databaseAuthToken, databaseUrl, hasAccounts } from "./env.ts";
import { pushSchema } from "./push-schema.ts";
import { makeTemplate, makeVaultDatabase } from "./vault-databases.ts";
import { isSlug, templatePlace, vaultPlace } from "./vault-url.ts";

const AT_ONCE = 10;

const everyone = async (url: string) => {
  const db = drizzle({ client: createClient({ authToken: databaseAuthToken(), url }) });

  try {
    const people = await db.select({ id: user.id }).from(user);

    return people.filter(({ id }) => isSlug(id));
  } finally {
    db.$client.close();
  }
};

const pushPerson = async (userId: string) => {
  const { url } = vaultPlace(userId);

  try {
    await pushSchema(url, ["vault"]);
  } catch {
    // WARNING: someone whose account was only half deleted has no database.
    await makeVaultDatabase(userId);
    await pushSchema(url, ["vault"]);
  }
};

/**
 * Makes every database's tables, or brings them up to date: the site's own, which holds one owner's
 * vault too, and with accounts the template and each person's. Turso takes a while over each, so this
 * is for a deployment, never a request.
 */
export const pushDatabases = async () => {
  const url = databaseUrl();

  if (url === undefined) {
    throw new Error("Missing TURSO_DATABASE_URL");
  }

  await pushSchema(url, ["site", "vault"]);

  if (!hasAccounts()) {
    return;
  }

  // WARNING: the template comes first: whoever signs up from here on gets a database that is up to date.
  await makeTemplate();
  await pushSchema(templatePlace().url, ["vault"]);

  const people = await everyone(url);

  for (let from = 0; from < people.length; from += AT_ONCE) {
    // oxlint-disable-next-line no-await-in-loop -- some at a time, or Turso refuses the rest
    await Promise.all(
      people.slice(from, from + AT_ONCE).map(async ({ id }) => {
        await pushPerson(id);
      }),
    );
  }
};
