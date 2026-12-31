import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import { sitePlace, templatePlace, vaultPlace } from "./database-places.ts";
import { user } from "./drizzle-schema-auth.ts";
import { pushSchema } from "./push-schema.ts";
import { credentialsAt } from "./turso.ts";
import { makeSharedDatabase, makeVaultDatabase } from "./vault-databases.ts";

const AT_ONCE = 10;

const everyone = async () => {
  const db = drizzle({ client: createClient(await credentialsAt(sitePlace().url)) });

  try {
    return await db.select({ id: user.id }).from(user);
  } finally {
    db.$client.close();
  }
};

const pushPerson = async (userId: string) => {
  const { url } = vaultPlace(userId);

  try {
    await pushSchema(url, "vault");
  } catch {
    // WARNING: someone whose account was only half deleted has no database.
    await makeVaultDatabase(userId);
    await pushSchema(url, "vault");
  }
};

/**
 * Makes the site's own database and the template where there are none, and brings every database's
 * tables up to date: theirs and each person's. Turso takes a while over each, so this is for a deployment, never a request.
 */
export const pushDatabases = async () => {
  await makeSharedDatabase(sitePlace());
  await pushSchema(sitePlace().url, "site");

  // WARNING: the template comes first: whoever signs up from here on gets a database that is up to date.
  await makeSharedDatabase(templatePlace());
  await pushSchema(templatePlace().url, "vault");

  const people = await everyone();

  for (let from = 0; from < people.length; from += AT_ONCE) {
    // oxlint-disable-next-line no-await-in-loop -- some at a time, or Turso refuses the rest
    await Promise.all(
      people.slice(from, from + AT_ONCE).map(async ({ id }) => {
        await pushPerson(id);
      }),
    );
  }
};
