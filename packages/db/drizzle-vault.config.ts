import type { Config } from "drizzle-kit";

import config from "./drizzle.config.ts";

export default {
  ...config,
  out: "./migrations/vault",
  schema: ["./src/drizzle-schema-vault.ts"],
} satisfies Config;
