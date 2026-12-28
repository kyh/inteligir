import { createHash, timingSafeEqual } from "node:crypto";

import { APIError, createAuthEndpoint, formCsrfMiddleware } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import type { BetterAuthPlugin } from "better-auth/types";
import { z } from "zod";

import { startBackground } from "../background.ts";
import { env } from "../env.ts";
import { pruneUnnamedRegistrations } from "./connected-assistants.ts";

const PATH = "/sign-in/owner";

/** Better Auth's users have an address. Nothing is ever sent to this one. */
const OWNER_EMAIL = "owner@inteligir.invalid";

const digest = (text: string) => createHash("sha256").update(text).digest();

const isPassword = (given: string, password: string) =>
  timingSafeEqual(digest(given), digest(password));

/** Signs the site's one owner in with the password its deployment was given. */
export const ownerSignIn = () =>
  ({
    endpoints: {
      signInOwner: createAuthEndpoint(
        PATH,
        {
          body: z.object({ password: z.string().max(1000) }),
          method: "POST",
          use: [formCsrfMiddleware],
        },
        async (endpoint) => {
          if (env.OWNER_PASSWORD === undefined) {
            throw APIError.from("SERVICE_UNAVAILABLE", {
              code: "NO_PASSWORD_SET",
              message: "This site has no OWNER_PASSWORD yet. Set one where it is deployed.",
            });
          }

          if (!isPassword(endpoint.body.password, env.OWNER_PASSWORD)) {
            throw APIError.from("UNAUTHORIZED", {
              code: "WRONG_PASSWORD",
              message: "That isn't the password.",
            });
          }

          const { internalAdapter } = endpoint.context;

          const findOwner = async () => {
            const found = await internalAdapter.findUserByEmail(OWNER_EMAIL);

            return found?.user ?? null;
          };

          const makeOwner = async () => {
            try {
              return await internalAdapter.createUser(
                { email: OWNER_EMAIL, emailVerified: true, name: "Owner" },
                { method: "email-password" },
              );
            } catch (error) {
              // Two first sign-ins at once: the other one made it.
              const made = await findOwner();

              if (made === null) {
                throw error;
              }

              return made;
            }
          };

          const user = (await findOwner()) ?? (await makeOwner());
          const session = await internalAdapter.createSession(user.id);
          await setSessionCookie(endpoint, { session, user });
          startBackground(async () => {
            await pruneUnnamedRegistrations(Date.now());
          }, "registrations");

          return await endpoint.json({ signedIn: true });
        },
      ),
    },
    id: "owner-sign-in",
  }) satisfies BetterAuthPlugin;
