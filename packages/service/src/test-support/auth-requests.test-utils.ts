import assert from "node:assert/strict";
import { randomInt } from "node:crypto";

import { getSiteDb } from "@repo/db/drizzle-client";
import { user } from "@repo/db/drizzle-schema-auth";
import { applySetCookies } from "better-auth/cookies";
import { eq } from "drizzle-orm";

import { APP_URL } from "../auth/app-url.ts";
import { getAuth } from "../auth/auth.ts";
import { handleAuthRequest } from "../auth/auth-route.ts";

export const ORIGIN = APP_URL;

export const CALLER_IP_HEADER = "x-forwarded-for";

const freshAddress = () =>
  `10.${String(randomInt(256))}.${String(randomInt(256))}.${String(randomInt(1, 255))}`;

interface AuthInit {
  readonly body?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly method?: "GET" | "POST";
}

export const authFetch = async (
  path: string,
  { body, headers = {}, method = "GET" }: AuthInit = {},
) =>
  await handleAuthRequest(
    new Request(new URL(`/api/auth${path}`, ORIGIN), {
      body,
      headers: { [CALLER_IP_HEADER]: freshAddress(), ...headers },
      method,
    }),
  );

export const authPost = async (
  path: string,
  body: Record<string, string>,
  headers: Record<string, string> = {},
) =>
  await authFetch(path, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", origin: ORIGIN, ...headers },
    method: "POST",
  });

export const ADA = "ada@example.com";

export const BOB = "bob@example.com";

/** The code that signs somebody in, as the site would send it. */
export const codeFor = async (email: string) => {
  const auth = await getAuth();

  return await auth.api.createVerificationOTP({ body: { email, type: "sign-in" } });
};

const findId = async (email: string) => {
  const [found] = await getSiteDb().select({ id: user.id }).from(user).where(eq(user.email, email));

  return found?.id ?? null;
};

/**
 * Signs somebody in and answers their session, as a `cookie` header. Whoever is new gets an account,
 * with what comes before the @ as their username.
 */
export const signIn = async (email = ADA) => {
  const known = { email, otp: await codeFor(email) };
  const isNew = (await findId(email)) === null;

  const response = await authPost(
    "/sign-in/email-otp",
    isNew ? { ...known, username: email.replace(/@.*$/u, "") } : known,
  );

  assert.strictEqual(response.status, 200);
  const headers = new Headers();
  applySetCookies(headers, response.headers.getSetCookie());

  return headers.get("cookie") ?? "";
};

/** Somebody's id, as the tables name them. Whoever is new gets an account first. */
export const personId = async (email = ADA) => {
  if ((await findId(email)) === null) {
    await signIn(email);
  }

  return (await findId(email)) ?? assert.fail(`${email} has no account`);
};
