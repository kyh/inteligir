import { createClient } from "@libsql/client";
import { push } from "drizzle-kit/cli";

import { databaseAuthToken } from "./env.ts";
import { schemaFiles } from "./schema-files.ts";
import type { DatabaseKind } from "./schema-files.ts";

const reach = async (url: string) => {
  const client = createClient({ authToken: databaseAuthToken(), url });

  try {
    await client.execute("select 1");
  } catch (error) {
    throw new Error(`The database at ${url} didn't answer.`, { cause: error });
  } finally {
    client.close();
  }
};

const pushTo = async (url: string, kind: DatabaseKind, explain: boolean) => {
  // WARNING: drizzle-kit ends the process, and says nothing, when it can't read a database.
  await reach(url);

  return await push({
    authToken: databaseAuthToken(),
    dialect: "turso",
    explain,
    schema: schemaFiles(kind),
    url,
  });
};

const WAY_ON = {
  site: 'To settle a rename or a loss of data, run "pnpm db:push-remote".',
  vault: "A vault's tables only ever gain something: leave what is there and add beside it.",
} satisfies Record<DatabaseKind, string>;

/**
 * Makes the tables at `url`, or brings them up to date. A push that would lose data, or can't tell a
 * rename from a new column, changes nothing and throws.
 */
export const pushSchema = async (url: string, kind: DatabaseKind) => {
  const report = await pushTo(url, kind, false);

  if (report.status !== "ok" && report.status !== "no_changes") {
    throw new Error(
      `The schema was not pushed to ${url}. ${WAY_ON[kind]} ${JSON.stringify(report, null, 2)}`,
    );
  }
};

/** Throws when a push to `url` would change its tables again. */
export const checkPushed = async (url: string, kind: DatabaseKind) => {
  const report = await pushTo(url, kind, true);

  if (report.status !== "no_changes") {
    throw new Error(`A second push would change ${url} again: ${JSON.stringify(report, null, 2)}`);
  }
};
