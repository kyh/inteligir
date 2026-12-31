import { databaseUrl } from "@repo/db/env";
import { pushDatabases } from "@repo/db/push-databases";
import { HAS_ACCOUNTS } from "@repo/service/auth/sign-in-method";
import { env } from "@repo/service/env";

// WARNING: a preview leaves the database alone, since it may well be the live site's.
if (env.VERCEL_ENV === "production") {
  if (env.OWNER_PASSWORD === undefined && !HAS_ACCOUNTS) {
    throw new Error(
      "Set OWNER_PASSWORD under Settings, Environment Variables in this Vercel project, then redeploy. It is the password you sign in with.",
    );
  }

  if (databaseUrl() === undefined) {
    throw new Error(
      "Connect a Turso database under Storage in this Vercel project, then redeploy.",
    );
  }

  await pushDatabases();

  console.log("Pushed the schema.");
}
