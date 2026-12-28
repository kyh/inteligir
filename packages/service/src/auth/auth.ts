import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { db } from "@repo/db/drizzle-client";
import { betterAuth } from "better-auth";

import { APP_URL, DEPLOYMENT_ORIGIN } from "../app-url.ts";
import { startBackground } from "../background.ts";
import { CLIENT_IP } from "../client-ip.ts";
import { env } from "../env.ts";
import { deriveSecret } from "../site-secret.ts";
import { oauthPlugins } from "./oauth.ts";
import { ownerSignIn } from "./owner-sign-in.ts";

const DAY_SECONDS = 24 * 60 * 60;

const createAuth = (secret: string) =>
  betterAuth({
    advanced: {
      backgroundTasks: {
        handler: (task) => {
          startBackground(async () => {
            await task;
          }, "auth");
        },
      },
      // Off outside production by default, where a suite would then prove nothing.
      disableOriginCheck: false,
      ipAddress: { ...CLIENT_IP },
    },
    baseURL: APP_URL,
    database: drizzleAdapter(db, { provider: "pg" }),
    plugins: [ownerSignIn(), ...oauthPlugins()],
    rateLimit: {
      customRules: { "/sign-in/owner": { max: 10, window: 60 } },
      enabled: true,
      max: 60,
      storage: "database",
      window: 60,
    },
    secret,
    session: { expiresIn: 60 * DAY_SECONDS },
    trustedOrigins: DEPLOYMENT_ORIGIN === null ? [] : [DEPLOYMENT_ORIGIN],
  });

type Auth = ReturnType<typeof createAuth>;

let made: Auth | null = null;

/** Signed with the owner's password too, so changing it signs every browser out. */
export const getAuth = async () => {
  made ??= createAuth(await deriveSecret("auth", env.OWNER_PASSWORD));

  return made;
};

/** The owner's session, or null. Reads nothing for a request that carries no cookie. */
export const readSession = async (headers: Pick<Headers, "get">) => {
  const cookie = headers.get("cookie");

  if (cookie === null) {
    return null;
  }

  const auth = await getAuth();

  return await auth.api.getSession({
    headers: new Headers({ cookie }),
    query: { disableRefresh: true },
  });
};
