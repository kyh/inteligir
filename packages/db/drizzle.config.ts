import type { Config } from "drizzle-kit";

import { databaseAuthToken, databaseUrl } from "./src/env.ts";

export default {
  dbCredentials: { authToken: databaseAuthToken(), url: databaseUrl() ?? "" },
  dialect: "turso",
  out: "./migrations/site",
  schema: ["./src/drizzle-schema-auth.ts", "./src/drizzle-schema.ts"],
} satisfies Config;
