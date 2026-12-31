import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { getDb } from "@repo/db/drizzle-client";
import { deleteVaultDatabase } from "@repo/db/vault-databases";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";

import { startBackground } from "../background.ts";
import { env } from "../env.ts";
import { APP_URL, DEPLOYMENT_URL } from "./app-url.ts";
import { clientIpOptionsOf } from "./client-ip.ts";
import { pruneUnnamedRegistrations } from "./connected-assistants.ts";
import { CODE_MINUTES, sendCode } from "./email-code.ts";
import { checkNewPerson, makePerson, signInSchema } from "./new-person.ts";
import { oauthPlugins } from "./oauth.ts";
import { ownerSignIn } from "./owner-sign-in.ts";
import { HAS_ACCOUNTS } from "./sign-in-method.ts";
import { deriveSecret } from "./site-secret.ts";

const SESSION_DAYS = 60;

// WARNING: a code is guessed three times and then void, but anyone can ask for another. Eight digits keep that hopeless.
const CODE_LENGTH = 8;

const TRIES = { max: 10, window: 60 };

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
    databaseHooks: {
      session: {
        create: {
          after: async () => {
            startBackground(async () => {
              await pruneUnnamedRegistrations(Date.now());
            }, "registrations");

            await Promise.resolve();
          },
        },
      },
      user: {
        create: {
          // WARNING: before the account, so nobody has one without a vault: a sign-in that fails here can be tried again.
          before: async (_, request) =>
            HAS_ACCOUNTS
              ? { data: { id: await makePerson(signInSchema.parse(request?.body).username) } }
              : undefined,
        },
      },
    },
    hooks: { before: checkNewPerson },
    plugins: [
      ownerSignIn(),
      emailOTP({
        expiresIn: CODE_MINUTES * 60,
        otpLength: CODE_LENGTH,
        sendVerificationOTP: async ({ email, otp }) => {
          await sendCode(email, otp);
        },
        storeOTP: "hashed",
      }),
      ...oauthPlugins(),
    ],
    rateLimit: {
      customRules: {
        "/email-otp/check-verification-otp": TRIES,
        "/sign-in/email-otp": TRIES,
        "/sign-in/owner": TRIES,
      },
      enabled: true,
      max: 60,
      storage: "database",
      window: 60,
    },
    secret,
    session: { expiresIn: SESSION_DAYS * 24 * 60 * 60 },
    trustedOrigins,
    user: {
      deleteUser: {
        // WARNING: the vault goes first: with the account gone, nothing would say whose it was.
        beforeDelete: async ({ id }) => {
          await deleteVaultDatabase(id);
        },
        enabled: HAS_ACCOUNTS,
      },
    },
  });

type Auth = ReturnType<typeof createAuth>;

export type Session = Auth["$Infer"]["Session"];

let instance: Auth | undefined;

/**
 * better-auth, built on first use, so importing this module (a build, a prerender) constructs
 * nothing. Its secret comes from the owner's password too, where there is one, so changing that signs
 * every browser out.
 */
export const getAuth = async () => {
  instance ??= createAuth(await deriveSecret("auth", env.OWNER_PASSWORD));

  return instance;
};

/** The session of whoever is signed in, or null. A request with no cookie is answered without the database. */
export const readSession = async (headers: Pick<Headers, "get">) => {
  const cookie = headers.get("cookie");

  if (cookie === null) {
    return null;
  }

  const auth = await getAuth();

  return await auth.api.getSession({ headers: new Headers({ cookie }) });
};
