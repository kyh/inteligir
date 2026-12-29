import assert from "node:assert/strict";
import { randomInt } from "node:crypto";

import { applySetCookies } from "better-auth/cookies";

import { APP_URL } from "../auth/app-url.ts";
import { readSession } from "../auth/auth.ts";
import { handleAuthRequest } from "../auth/auth-route.ts";
import { OWNER_PASSWORD } from "./env.ts";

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

export const signIn = async (body: Record<string, string>, headers: Record<string, string> = {}) =>
  await authFetch("/sign-in/owner", {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", origin: ORIGIN, ...headers },
    method: "POST",
  });

/** The owner's session, as a `cookie` header. */
export const ownerCookie = async () => {
  const response = await signIn({ password: OWNER_PASSWORD });
  assert.strictEqual(response.status, 200);
  const headers = new Headers();
  applySetCookies(headers, response.headers.getSetCookie());

  return headers.get("cookie") ?? "";
};

/** The owner's user, as the tables name them. */
export const ownerId = async () => {
  const session = await readSession(new Headers({ cookie: await ownerCookie() }));
  assert.ok(session);

  return session.user.id;
};
