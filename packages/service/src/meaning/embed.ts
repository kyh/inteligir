import { EMBEDDING_DIMENSIONS } from "@repo/db/drizzle-schema-vault";
import { createGateway, embedMany, RetryError } from "ai";
import { z } from "zod";

import { env } from "../env.ts";
import { ModelRefusalError } from "./model-refusal-error.ts";

const STAND_IN = env.VERCEL === undefined ? env.AI_GATEWAY_STAND_IN : undefined;

// WARNING: on Vercel with no key of its own, the gateway takes the deployment's token from the request being answered.
const gateway = createGateway(
  STAND_IN === undefined
    ? { apiKey: env.AI_GATEWAY_API_KEY }
    : { apiKey: "stand-in", baseURL: STAND_IN },
);

// WARNING: embeddings of two models can't be compared: a change here needs every note read again.
const MODEL = gateway.embeddingModel("openai/text-embedding-3-small");

const NO_CREDIT =
  "Vercel's AI Gateway turned this site down. Check the credits and card under AI Gateway in your Vercel account.";

const REFUSALS: ReadonlyMap<number, string> = new Map([
  [
    401,
    "Vercel's AI Gateway doesn't know this site. Outside Vercel, the site needs an AI_GATEWAY_API_KEY.",
  ],
  [402, NO_CREDIT],
  [403, NO_CREDIT],
  [429, "Vercel's AI Gateway asked this site to slow down. It goes on at the next change."],
]);

const NO_ANSWER = "Vercel's AI Gateway didn't answer. This site tries again at the next change.";

const refusedSchema = z.object({ statusCode: z.number() });

const refusalFor = (cause: unknown) => {
  const refused = refusedSchema.safeParse(RetryError.isInstance(cause) ? cause.lastError : cause);
  const status = refused.success ? refused.data.statusCode : 0;

  return new ModelRefusalError(REFUSALS.get(status) ?? NO_ANSWER, { cause });
};

/** Where the meaning of each text lies, in the order given. */
export const embedTexts = async (texts: readonly string[], deadlineMs: number) => {
  try {
    const { embeddings } = await embedMany({
      abortSignal: AbortSignal.timeout(deadlineMs),
      dimensions: EMBEDDING_DIMENSIONS,
      model: MODEL,
      providerOptions: { gateway: { disallowPromptTraining: true } },
      values: [...texts],
    });

    return embeddings;
  } catch (error) {
    throw refusalFor(error);
  }
};
