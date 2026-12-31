import { once } from "node:events";
import { createServer } from "node:http";
import { json } from "node:stream/consumers";

import { z } from "zod";

const askSchema = z.object({ dimensions: z.int(), values: z.array(z.string()) });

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

/**
 * Stands in for Vercel's AI Gateway, over HTTP: an embedding says which words a text holds, those
 * that mean the same as one. After `failWith`, every call answers that status, until it is given null.
 */
export const startFakeModel = async ({ port = 0 }: { port?: number } = {}) => {
  const asked: string[] = [];
  let failure: number | null = null;

  const server = createServer((request, response) => {
    void (async () => {
      const { dimensions, values } = askSchema.parse(await json(request));
      asked.push(...values);
      response.writeHead(failure ?? 200, { "content-type": "application/json" });

      response.end(
        JSON.stringify(
          failure === null
            ? { embeddings: values.map((value) => embeddingOf(value, dimensions)) }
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
  };
};
