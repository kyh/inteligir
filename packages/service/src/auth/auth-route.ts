import { makeSignature } from "better-auth/crypto";
import { z } from "zod";

import { getAuth, withoutAuthToken } from "./auth.ts";

const DEVICE_TOKEN_ROUTE = "POST /api/auth/device/token";

const CLIENT_ROUTES: ReadonlySet<string> = new Set([
  "GET /api/auth/device",
  "POST /api/auth/device/approve",
  "POST /api/auth/device/code",
  "POST /api/auth/device/deny",
  DEVICE_TOKEN_ROUTE,
  "GET /api/auth/callback/claude",
  "GET /api/auth/error",
  "GET /api/auth/get-session",
  "GET /api/auth/oauth2/authorize",
  "POST /api/auth/oauth2/consent",
  "POST /api/auth/oauth2/register",
  "POST /api/auth/oauth2/revoke",
  "POST /api/auth/oauth2/token",
  "POST /api/auth/email-otp/send-verification-otp",
  "POST /api/auth/sign-in/email-otp",
  "POST /api/auth/sign-in/social",
  "POST /api/auth/sign-out",
]);

const grantedSchema = z.looseObject({ access_token: z.string().min(1) });

const signedBearer = async (token: string) => {
  const { secret } = await getAuth().$context;

  return encodeURIComponent(`${token}.${await makeSignature(token, secret)}`);
};

const withSignedBearer = async (answer: Response) => {
  if (!answer.ok) {
    return answer satisfies Response;
  }

  const granted = grantedSchema.parse(await answer.json());
  const headers = new Headers(answer.headers);
  headers.delete("content-length");

  return Response.json(
    { ...granted, access_token: await signedBearer(granted.access_token) },
    { headers, status: answer.status },
  ) satisfies Response;
};

export const handleAuthRequest = async (request: Request) => {
  const route = `${request.method} ${new URL(request.url).pathname}`;

  if (!CLIENT_ROUTES.has(route)) {
    return new Response("not found", { status: 404 });
  }

  const answer = withoutAuthToken(await getAuth().handler(request));

  return route === DEVICE_TOKEN_ROUTE ? await withSignedBearer(answer) : answer;
};
