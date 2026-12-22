import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { signInCodeRefusal } from "@repo/contract/account/account-schema";
import { createAuthClient } from "better-auth/client";
import { deviceAuthorizationClient, emailOTPClient } from "better-auth/client/plugins";
import { z } from "zod";

/** Every call returns its data or throws; `answerOf` turns a refusal back into a value for a form. */
export const authClient = createAuthClient({
  fetchOptions: { throw: true },
  plugins: [deviceAuthorizationClient(), emailOTPClient(), oauthProviderClient()],
});

const refusedSchema = z.object({ error: z.unknown(), status: z.number() });

const refusalBodySchema = z
  .looseObject({
    code: z.string().optional(),
    error_description: z.string().min(1).optional(),
    message: z.string().min(1).optional(),
  })
  .catch({});

/**
 * A call's data, or what the server refused it with: the thrown error's own `message` is only the
 * status text. A call no server answered throws on, so its caller can say the site wasn't reached.
 */
export const answerOf = async <T>(call: Promise<T>) => {
  try {
    return { data: await call, error: null };
  } catch (error) {
    const refused = refusedSchema.safeParse(error);

    if (!refused.success) {
      throw error;
    }

    const { code, error_description, message } = refusalBodySchema.parse(refused.data.error);

    return {
      data: null,
      error: { code, description: error_description, message, status: refused.data.status },
    };
  }
};

export const AUTH_FALLBACK_ERROR = "Something went wrong — try again.";

export const authErrorMessage = (
  error: { code?: string | undefined; message?: string | undefined } | null,
) => signInCodeRefusal(error?.code) ?? error?.message ?? AUTH_FALLBACK_ERROR;

export interface SignedIn {
  readonly email: string;
  readonly name: string;
}

interface SessionUser extends SignedIn {
  readonly id: string;
}

export type SessionState =
  | { readonly kind: "signed-in"; readonly user: SessionUser }
  | { readonly kind: "signed-out" }
  | { readonly kind: "unknown" };

export const activeSession: () => Promise<SessionState> = async () => {
  try {
    const { data, error } = await answerOf(authClient.getSession());

    if (error !== null) {
      return { kind: error.status === 401 ? "signed-out" : "unknown" } satisfies SessionState;
    }

    if (data === null) {
      return { kind: "signed-out" } satisfies SessionState;
    }

    const { email, id, name } = data.user;

    return { kind: "signed-in", user: { email, id, name } } satisfies SessionState;
  } catch {
    return { kind: "unknown" } satisfies SessionState;
  }
};

export const SESSION_READ_MS = 3_600_000;

export const keepSession = (read: () => Promise<void>) => {
  const timer = setInterval(() => {
    void read();
  }, SESSION_READ_MS);

  return () => {
    clearInterval(timer);
  };
};
