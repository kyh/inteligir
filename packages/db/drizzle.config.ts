import type { Config } from "drizzle-kit";

import { databaseAuthToken, databaseUrl } from "./src/env.ts";
import { schemaFiles } from "./src/schema-files.ts";

/** For drizzle-kit's own commands, which are about the site's database. */
export default {
  dbCredentials: { authToken: databaseAuthToken(), url: databaseUrl() ?? "" },
  dialect: "turso",
  schema: schemaFiles("site"),
} satisfies Config;
