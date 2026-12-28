import type { Config } from "drizzle-kit";

import { SCHEMA } from "./src/own-schema.ts";

/** @public */
export default {
  dialect: "postgresql",
  out: "./migrations",
  schema: ["./src/auth-schema.ts", "./src/own-schema.ts", "./src/site-schema.ts"],
  schemaFilter: [SCHEMA],
} satisfies Config;
