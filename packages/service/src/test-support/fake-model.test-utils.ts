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
    ]),
  ),
});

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

const writtenOf = (text: string) => ({
  content: [{ text, type: "text" }],
  finishReason: { raw: "end_turn", unified: "stop" },
  usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } },
  warnings: [],
});

const FIRST_NOTE_SAYS = {
  introduction: { sentences: [{ notes: [1], text: "The first note says so." }] },
  sections: [],
};

/**
 * Stands in for Vercel's AI Gateway, over HTTP: an embedding says which words a text holds, those
 * that mean the same as one. What it writes is what `writeNext` was given, and otherwise rests on the
 * first note it was sent. After `failWith`, every call answers that status, until it is given null.
 */
export const startFakeModel = async ({ port = 0 }: { port?: number } = {}) => {
  const asked: string[] = [];
  let failure: number | null = null;
  let written = JSON.stringify(FIRST_NOTE_SAYS);

  const answerTo = async (request: IncomingMessage) => {
    const body = await json(request);

    if (request.url?.endsWith("/language-model") === true) {
      const { prompt } = writeSchema.parse(body);

      asked.push(
        ...prompt.flatMap(({ content, role }) =>
          role === "user" ? content.map(({ text }) => text) : [],
        ),
      );

      return writtenOf(written);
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
    close: async () => {
      server.close();
      server.closeAllConnections();
      await once(server, "close");
    },
    failWith: (status: number | null) => {
      failure = status;
    },
    writeNext: (answer: string) => {
      written = answer;
    },
  };
};
