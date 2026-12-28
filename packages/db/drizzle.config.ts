import type { Config } from "drizzle-kit";

import { directPostgresUrl } from "./src/env.ts";

export default {
  dbCredentials: { url: directPostgresUrl() ?? "" },
  dialect: "postgresql",
  out: "./migrations",
  schema: ["./src/drizzle-schema-auth.ts", "./src/drizzle-schema.ts"],
  schemaFilter: ["public"],
} satisfies Config;
