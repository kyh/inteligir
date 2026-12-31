import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { getDb } from "@repo/db/drizzle-client";
import { betterAuth } from "better-auth";

import { startBackground } from "../background.ts";
import { env } from "../env.ts";
import { APP_URL, DEPLOYMENT_URL } from "./app-url.ts";
import { clientIpOptionsOf } from "./client-ip.ts";
import { oauthPlugins } from "./oauth.ts";
import { ownerSignIn } from "./owner-sign-in.ts";
import { deriveSecret } from "./site-secret.ts";

const SESSION_DAYS = 60;

const trustedOrigins = DEPLOYMENT_URL === null ? [APP_URL] : [APP_URL, DEPLOYMENT_URL];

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
      defaultCookieAttributes: {
        sameSite: "lax",
        secure: true,
      },
      // WARNING: better-auth turns this check off outside production by default, where a suite would then prove nothing.
      disableOriginCheck: false,
      ipAddress: clientIpOptionsOf(env),
    },
    baseURL: APP_URL,
    database: drizzleAdapter(getDb(), {
      provider: "sqlite",
    }),
    plugins: [ownerSignIn(), ...oauthPlugins()],
    rateLimit: {
      customRules: { "/sign-in/owner": { max: 10, window: 60 } },
      enabled: true,
      max: 60,
      storage: "database",
      window: 60,
    },
    secret,
    session: { expiresIn: SESSION_DAYS * 24 * 60 * 60 },
    trustedOrigins,
  });

type Auth = ReturnType<typeof createAuth>;

export type Session = Auth["$Infer"]["Session"];

let instance: Auth | undefined;

/**
 * better-auth, built on first use, so importing this module (a build, a prerender) constructs
 * nothing. Its secret comes from the owner's password too, so changing that signs every browser out.
 */
export const getAuth = async () => {
  instance ??= createAuth(await deriveSecret("auth", env.OWNER_PASSWORD));

  return instance;
};

/** The owner's session, or null. A request with no cookie is answered without the database. */
export const readSession = async (headers: Pick<Headers, "get">) => {
  const cookie = headers.get("cookie");

  if (cookie === null) {
    return null;
  }

  const auth = await getAuth();

  return await auth.api.getSession({ headers: new Headers({ cookie }) });
};
