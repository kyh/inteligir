import { getAuth } from "./auth.ts";
import { HAS_ACCOUNTS } from "./sign-in-method.ts";

const CLIENT_ROUTES: ReadonlySet<string> = new Set([
  "GET /api/auth/error",
  "GET /api/auth/oauth2/authorize",
  "POST /api/auth/oauth2/consent",
  "POST /api/auth/oauth2/register",
  "POST /api/auth/oauth2/revoke",
  "POST /api/auth/oauth2/token",
  "POST /api/auth/sign-out",
  ...(HAS_ACCOUNTS
    ? [
        "POST /api/auth/delete-user",
        "POST /api/auth/email-otp/check-verification-otp",
        "POST /api/auth/email-otp/send-verification-otp",
        "POST /api/auth/sign-in/email-otp",
      ]
    : ["POST /api/auth/sign-in/owner"]),
]);

export const handleAuthRequest = async (request: Request) => {
  if (!CLIENT_ROUTES.has(`${request.method} ${new URL(request.url).pathname}`)) {
    return new Response("not found", { status: 404 });
  }

  const auth = await getAuth();

  return await auth.handler(request);
};
