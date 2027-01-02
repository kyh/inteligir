import { EMBEDDING_DIMENSIONS } from "@repo/db/drizzle-schema-vault";
import {
  createGateway,
  embedMany,
  generateText,
  isStepCount,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  Output,
  RetryError,
} from "ai";
import type { LanguageModelUsage, ToolSet } from "ai";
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
const EMBEDDER = gateway.embeddingModel("openai/text-embedding-3-small");

const WRITER = gateway.languageModel("anthropic/claude-sonnet-5.6");

const WRITING_MS = 120_000;

// WARNING: what the model thinks counts too, and an answer cut short is thrown away.
const WRITTEN_MAX_TOKENS = 16_000;

const NO_CREDIT =
  "Vercel's AI Gateway turned this site down. Whoever runs the site can check its credits and card there.";

const SLOW_DOWN = "Vercel's AI Gateway asked this site to slow down.";

const NO_ANSWER = "Vercel's AI Gateway didn't answer.";

const NO_SENSE = "The AI model's answer couldn't be used.";

const REFUSALS: ReadonlyMap<number, string> = new Map([
  [
    401,
    "Vercel's AI Gateway doesn't know this site. Outside Vercel, the site needs an AI_GATEWAY_API_KEY.",
  ],
  [402, NO_CREDIT],
  [403, NO_CREDIT],
  [429, SLOW_DOWN],
]);

const refusedSchema = z.object({ statusCode: z.number() });

const problemOf = (cause: unknown) => {
  if (NoObjectGeneratedError.isInstance(cause) || NoOutputGeneratedError.isInstance(cause)) {
    return NO_SENSE;
  }

  const refused = refusedSchema.safeParse(RetryError.isInstance(cause) ? cause.lastError : cause);

  return REFUSALS.get(refused.success ? refused.data.statusCode : 0) ?? NO_ANSWER;
};

const PASSING: ReadonlySet<string> = new Set([NO_ANSWER, NO_SENSE, SLOW_DOWN]);

const refusalFor = (cause: unknown, whatNext: string) => {
  const problem = problemOf(cause);

  return new ModelRefusalError(PASSING.has(problem) ? `${problem} ${whatNext}` : problem, {
    // WARNING: an answer that couldn't be read is quoted in its error, which would log what notes say.
    cause: problem === NO_SENSE ? undefined : cause,
  });
};

/** What to do about a model that gave no answer this time, for somebody who waits for one. */
export const TRY_AGAIN = "Try again in a minute.";

/** Where the meaning of each text lies, in the order given. */
export const embedTexts = async (
  texts: readonly string[],
  deadlineMs: number,
  whatNext = "This site tries again at the next change.",
) => {
  try {
    const { embeddings } = await embedMany({
      abortSignal: AbortSignal.timeout(deadlineMs),
      dimensions: EMBEDDING_DIMENSIONS,
      model: EMBEDDER,
      providerOptions: { gateway: { disallowPromptTraining: true } },
      values: [...texts],
    });

    return embeddings;
  } catch (error) {
    throw refusalFor(error, whatNext);
  }
};

/** What a call took, in tokens. */
export interface ModelUsage {
  readonly input: number;
  readonly output: number;
}

type OnUsage = (usage: ModelUsage) => Promise<void>;

const usageOf = ({ inputTokens, outputTokens }: LanguageModelUsage) =>
  ({ input: inputTokens ?? 0, output: outputTokens ?? 0 }) satisfies ModelUsage;

// WARNING: other companies run this model too, and people are told that Anthropic gets their notes.
const WRITING = {
  maxOutputTokens: WRITTEN_MAX_TOKENS,
  model: WRITER,
  providerOptions: { gateway: { disallowPromptTraining: true, only: ["anthropic"] } },
  reasoning: "low",
} as const;

/** What the writing model makes of `prompt`, told by `instructions` what to do with it. */
export const writeFrom = async <Answer>(
  schema: z.ZodType<Answer>,
  { instructions, onUsage, prompt }: { instructions: string; onUsage?: OnUsage; prompt: string },
) => {
  try {
    const { output, usage } = await generateText({
      ...WRITING,
      abortSignal: AbortSignal.timeout(WRITING_MS),
      instructions,
      output: Output.object({ schema }),
      prompt,
    });

    await onUsage?.(usageOf(usage));

    return output;
  } catch (error) {
    throw refusalFor(error, TRY_AGAIN);
  }
};

/**
 * Has the writing model do what `instructions` and `prompt` say with `tools`, in `steps` turns at most,
 * and answers what it says at the end.
 */
export const workWith = async (
  tools: ToolSet,
  {
    deadlineMs,
    instructions,
    onUsage,
    prompt,
    steps,
  }: {
    deadlineMs: number;
    instructions: string;
    onUsage: OnUsage;
    prompt: string;
    steps: number;
  },
) => {
  try {
    const { finishReason, text } = await generateText({
      ...WRITING,
      abortSignal: AbortSignal.timeout(deadlineMs),
      instructions,
      onStepEnd: async ({ usage }) => {
        await onUsage(usageOf(usage));
      },
      prompt,
      stopWhen: isStepCount(steps),
      tools,
    });

    return { isDone: finishReason === "stop", text };
  } catch (error) {
    throw refusalFor(error, TRY_AGAIN);
  }
};
