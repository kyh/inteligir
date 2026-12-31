import type { Config } from "drizzle-kit";

import { databaseAuthToken, databaseUrl } from "./src/env.ts";
import { schemaFiles } from "./src/schema-files.ts";

export default {
  dbCredentials: { authToken: databaseAuthToken(), url: databaseUrl() ?? "" },
  dialect: "turso",
  schema: schemaFiles(["site", "vault"]),
} satisfies Config;
