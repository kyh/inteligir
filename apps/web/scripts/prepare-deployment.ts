import { databaseAuthToken, databaseUrl, tursoApiToken, tursoOrg } from "@repo/db/env";
import { pushDatabases } from "@repo/db/push-databases";
import { env } from "@repo/service/env";

const NEEDED = {
  TURSO_API_TOKEN: tursoApiToken(),
  TURSO_AUTH_TOKEN: databaseAuthToken(),
  TURSO_DATABASE_URL: databaseUrl(),
  TURSO_ORG: tursoOrg(),
};

const refuse = (what: string) => {
  throw new Error(
    `${what} under Settings, Environment Variables in this Vercel project, then redeploy. https://github.com/kyh/inteligir#set-it-up says how to get each.`,
  );
};

// WARNING: a preview leaves the databases alone, since they may well be the live site's.
if (env.VERCEL_ENV === "production") {
  const missing = Object.entries(NEEDED).flatMap(([name, value]) =>
    value === undefined ? [name] : [],
  );

  if (missing.length > 0) {
    refuse(`Set ${missing.join(", ")}`);
  }

  if ((env.ACCOUNTS_EMAIL_FROM === undefined) !== (env.RESEND_API_KEY === undefined)) {
    refuse("To email sign-in codes, set both ACCOUNTS_EMAIL_FROM and RESEND_API_KEY");
  }

  await pushDatabases();

  console.log("Pushed the schema to every database.");
}
