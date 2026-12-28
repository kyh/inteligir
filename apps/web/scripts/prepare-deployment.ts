import { migrateDatabase } from "@repo/db/migrate-database";
import { env, vercelEnv } from "@repo/service/env";

// Before the live site is built: it has its password, and its tables are up to date. A preview
// leaves the database alone, since it may well be the live site's.
if (vercelEnv() === "production") {
  if (env.OWNER_PASSWORD === undefined) {
    throw new Error(
      "Set OWNER_PASSWORD under Settings, Environment Variables in this Vercel project, then redeploy. It is the password you sign in with.",
    );
  }

  await migrateDatabase();
}
