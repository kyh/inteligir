import { usernameSchema } from "@repo/contract/username";
import { makeVaultDatabase } from "@repo/db/vault-databases";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { z } from "zod";

import { env } from "../env.ts";

/** What a sign-in with a code says of somebody who may be new. */
export const signInSchema = z.object({
  email: z.string().toLowerCase(),
  username: z.string().optional(),
});

const pickedUsername = (asked: string | undefined) => {
  if (asked === undefined) {
    throw APIError.from("BAD_REQUEST", {
      code: "USERNAME_NEEDED",
      message: "Pick a username to make your account.",
    });
  }

  const username = usernameSchema.safeParse(asked);

  if (!username.success) {
    throw APIError.from("BAD_REQUEST", {
      code: "USERNAME_REFUSED",
      message: `${username.error.issues[0]?.message ?? "Pick another username"}.`,
    });
  }

  return username.data;
};

const taken = () =>
  APIError.from("BAD_REQUEST", { code: "USERNAME_TAKEN", message: "That username is taken." });

/**
 * Refuses a sign-up that can't work before its code is used up, so that somebody can pick another
 * username with the same one.
 */
export const checkNewPerson = createAuthMiddleware(async ({ body, context, path }) => {
  const asked = signInSchema.safeParse(body);

  if (path !== "/sign-in/email-otp" || asked.data?.username === undefined) {
    return;
  }

  if (env.ACCOUNTS_ONLY_FOR?.has(asked.data.email) === false) {
    throw APIError.from("FORBIDDEN", {
      code: "SIGN_UP_CLOSED",
      message: "This site isn't open to new accounts yet.",
    });
  }

  if ((await context.internalAdapter.findUserById(pickedUsername(asked.data.username))) !== null) {
    throw taken();
  }
});

/** Makes a new person's database and answers the username it is named after, their id from then on. */
export const makePerson = async (asked: string | undefined) => {
  const username = pickedUsername(asked);

  // WARNING: a database that was there already is somebody else's, never this person's.
  if (!(await makeVaultDatabase(username))) {
    throw taken();
  }

  return username;
};
