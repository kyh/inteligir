import { APICallError, generateText, Output } from "ai";
import { z } from "zod";

import { gatewayReachable } from "../agent/availability.ts";
import type { AnswerValue, Wanted } from "./autofill-values.ts";

const FILLER_MODEL = "anthropic/claude-haiku-5.5";

const TEXT_MAX = 8000;

export interface AutofillAsk {
  readonly title: string;
  readonly url: string | null;
  readonly text: string;
  readonly wanted: readonly Wanted[];
}

const answerSchema = z.object({
  values: z.array(
    z.object({
      name: z.string(),
      value: z.union([z.string(), z.array(z.string())]).nullable(),
    }),
  ),
});

const wantedLine = (wanted: Wanted) => {
  const kind =
    wanted.type === "text"
      ? "text"
      : `${wanted.type === "select" ? "one" : "any"} of: ${wanted.options.join(" | ")}`;

  return `- ${wanted.name} (${kind}): ${wanted.prompt}`;
};

const promptOf = (ask: AutofillAsk) =>
  [
    "Fill in properties of a file in someone's personal workspace, from the file below.",
    "Answer each property by its name. A text value is plain text in the file's own language, with no preamble. An option value must be one of the options listed, spelled as listed; never invent one. Answer null when the file doesn't say.",
    `Properties:\n${ask.wanted.map(wantedLine).join("\n")}`,
    `Title: ${ask.title}`,
    ask.url === null ? "" : `Address: ${ask.url}`,
    `Text:\n${ask.text.slice(0, TEXT_MAX)}`,
  ]
    .filter((part) => part !== "")
    .join("\n\n");

export type AutofillAnswer = ReadonlyMap<string, AnswerValue>;

export const askAutofill = async (ask: AutofillAsk) => {
  if (!gatewayReachable()) {
    return null;
  }

  try {
    const { output } = await generateText({
      maxOutputTokens: 1200,
      maxRetries: 1,
      model: FILLER_MODEL,
      output: Output.object({ schema: answerSchema }),
      prompt: promptOf(ask),
    });

    const answer: AutofillAnswer = new Map(output.values.map(({ name, value }) => [name, value]));

    return answer;
  } catch (error) {
    if (APICallError.isInstance(error) && error.isRetryable) {
      throw error;
    }

    console.warn({ error: String(error), event: "autofill-unanswered" });

    return null;
  }
};
