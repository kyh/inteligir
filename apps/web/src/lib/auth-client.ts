import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { createAuthClient } from "better-auth/client";
import { z } from "zod";

/** Every call returns its data or throws; `answerOf` turns a refusal back into a value for a form. */
export const authClient = createAuthClient({
  fetchOptions: { throw: true },
  plugins: [oauthProviderClient()],
});

const refusedSchema = z.object({ error: z.unknown(), status: z.number() });

const refusalBodySchema = z
  .looseObject({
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
    return { data: await call, refusal: null };
  } catch (error) {
    const refused = refusedSchema.safeParse(error);

    if (!refused.success) {
      throw error;
    }

    const { error_description, message } = refusalBodySchema.parse(refused.data.error);

    return {
      data: null,
      refusal: error_description ?? message ?? "Something went wrong. Try again.",
    };
  }
};
