import { push } from "drizzle-kit/cli";

import { databaseAuthToken } from "./env.ts";
import { schemaFiles } from "./schema-files.ts";
import type { TableSet } from "./schema-files.ts";

/**
 * Makes the tables at `url`, or brings them up to date. `sets` names all that the database holds: a
 * push takes away the empty tables it isn't told of. One that would lose data, or can't tell a rename
 * from a new column, changes nothing and throws.
 */
export const pushSchema = async (url: string, sets: readonly TableSet[]) => {
  const report = await push({
    authToken: databaseAuthToken(),
    dialect: "turso",
    schema: schemaFiles(sets),
    url,
  });

  if (report.status !== "ok" && report.status !== "no_changes") {
    throw new Error(
      `The schema was not pushed to ${url}. To settle a rename or a loss of data, run "pnpm db:push-remote". ${JSON.stringify(report, null, 2)}`,
    );
  }
};
