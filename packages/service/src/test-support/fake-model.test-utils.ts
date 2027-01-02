import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage } from "node:http";
import { json } from "node:stream/consumers";

import { z } from "zod";

const embedSchema = z.object({ dimensions: z.int(), values: z.array(z.string()) });

const writeSchema = z.object({
  prompt: z.array(
    z.discriminatedUnion("role", [
      z.object({ content: z.string(), role: z.literal("system") }),
      z.object({ content: z.array(z.object({ text: z.string() })), role: z.literal("user") }),
      z.object({ content: z.array(z.unknown()), role: z.literal("assistant") }),
      z.object({
        content: z.array(z.object({ output: z.object({ value: z.unknown() }) })),
        role: z.literal("tool"),
      }),
    ]),
  ),
  tools: z.array(z.object({ name: z.string() })).default([]),
});

/** A call of one of the tools the model is given. */
export interface FakeCall {
  readonly input: z.infer<ReturnType<typeof z.json>>;
  readonly tool: string;
}

const WORDS_THAT_MEAN_THE_SAME = [
  ["dog", "puppy", "hound"],
  ["earth", "soil", "loam"],
  ["bread", "sourdough", "loaf"],
];

const placeOf = (word: string, dimensions: number) => {
  const known = WORDS_THAT_MEAN_THE_SAME.find((words) => words.includes(word))?.[0] ?? word;
  let place = 0;

  for (const letter of known) {
    place = (place * 31 + (letter.codePointAt(0) ?? 0)) % dimensions;
  }

  return place;
};

const embeddingOf = (text: string, dimensions: number) => {
  const embedding = Array.from({ length: dimensions }, () => 0);

  for (const word of text.toLowerCase().match(/\p{L}{3,}/gu) ?? ["nothing"]) {
    embedding[placeOf(word, dimensions)] = 1;
  }

  return embedding;
};

const TOOK = {
  usage: { inputTokens: { total: 1000 }, outputTokens: { total: 100 } },
  warnings: [],
};

const writtenOf = (text: string) => ({
  ...TOOK,
  content: [{ text, type: "text" }],
  finishReason: { raw: "end_turn", unified: "stop" },
});

const calledOf = ({ input, tool }: FakeCall) => ({
  ...TOOK,
  content: [
    {
      input: JSON.stringify(input),
      toolCallId: crypto.randomUUID(),
      toolName: tool,
      type: "tool-call",
    },
  ],
  finishReason: { raw: "tool_use", unified: "tool-calls" },
});

const FIRST_NOTE_SAYS = {
  introduction: { sentences: [{ notes: [1], text: "The first note says so." }] },
  sections: [],
};

/**
 * Stands in for Vercel's AI Gateway, over HTTP: an embedding says which words a text holds, those
 * that mean the same as one. What it writes is what `writeNext` was given, and otherwise rests on the
 * first note it was sent. Given tools, it first makes the calls of `callNext`, one a turn, and `told`
 * is what they answered. After `failWith`, every call answers that status, until it is given null.
 */
export const startFakeModel = async ({ port = 0 }: { port?: number } = {}) => {
  const asked: string[] = [];
  const calls: FakeCall[] = [];
  const told: unknown[] = [];
  let failure: number | null = null;
  let written = JSON.stringify(FIRST_NOTE_SAYS);

  const answerTo = async (request: IncomingMessage) => {
    const body = await json(request);

    if (request.url?.endsWith("/language-model") === true) {
      const { prompt, tools } = writeSchema.parse(body);
      const last = prompt.at(-1);

      asked.push(
        ...prompt.flatMap(({ content, role }) =>
          role === "user" ? content.map(({ text }) => text) : [],
        ),
      );

      if (last?.role === "tool") {
        told.push(...last.content.map(({ output }) => output.value));
      }

      const call = tools.length === 0 ? undefined : calls.shift();

      return call === undefined ? writtenOf(written) : calledOf(call);
    }

    const { dimensions, values } = embedSchema.parse(body);
    asked.push(...values);

    return { embeddings: values.map((value) => embeddingOf(value, dimensions)) };
  };

  const server = createServer((request, response) => {
    void (async () => {
      const answer = await answerTo(request);
      response.writeHead(failure ?? 200, { "content-type": "application/json" });

      response.end(
        JSON.stringify(
          failure === null
            ? answer
            : { error: { message: "Refused", type: "invalid_request_error" } },
        ),
      );
    })();
  });

  server.listen(port, "127.0.0.1");
  await once(server, "listening");

  return {
    asked,
    callNext: (...next: readonly FakeCall[]) => {
      calls.push(...next);
    },
    close: async () => {
      server.close();
      server.closeAllConnections();
      await once(server, "close");
    },
    failWith: (status: number | null) => {
      failure = status;
    },
    told,
    writeNext: (answer: string) => {
      written = answer;
    },
  };
};
