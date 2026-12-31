import type { Config } from "drizzle-kit";

import { sitePlace } from "./src/database-places.ts";
import { schemaFiles } from "./src/schema-files.ts";
import { credentialsAt } from "./src/turso.ts";

/** For drizzle-kit's own commands, which are about the site's database. */
export default {
  dbCredentials: await credentialsAt(sitePlace().url),
  dialect: "turso",
  schema: schemaFiles("site"),
} satisfies Config;
