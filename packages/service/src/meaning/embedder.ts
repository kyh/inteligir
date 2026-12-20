import { MEANING_DIMENSIONS } from "@repo/db/workspace-schema";
import { embedMany } from "ai";
import { z } from "zod";

import { gatewayReachable } from "../agent/availability.ts";
import { isStopword, stemToken, tokenize } from "../search/search-query.ts";

const GATEWAY_MODEL = "openai/text-embedding-3-small";

export const MEANING_TEXT_MAX = 8000;

const HASH_MODULUS = 4_294_967_291;

const hashOf = (word: string) => {
  let hash = 7;

  for (const unit of word) {
    hash = (hash * 31 + (unit.codePointAt(0) ?? 0)) % HASH_MODULUS;
  }

  return hash;
};

const unit = (vector: number[]) => {
  const length = Math.hypot(...vector);

  return length === 0 ? vector : vector.map((value) => value / length);
};

const hashedEmbedding = (text: string) => {
  const vector = Array.from({ length: MEANING_DIMENSIONS }, () => 0);

  for (const token of tokenize(text)) {
    if (token.length > 2 && !isStopword(token)) {
      const hash = hashOf(stemToken(token));
      const at = hash % MEANING_DIMENSIONS;
      vector[at] = (vector[at] ?? 0) + (Math.floor(hash / MEANING_DIMENSIONS) % 2 === 0 ? 1 : -1);
    }
  }

  return unit(vector);
};

const PREFIX_MIN = 500;

const refusedInput = z.object({ statusCode: z.literal(400) });

const prefixesOf = (text: string) => {
  const prefixes = [text];

  for (
    let length = Math.floor(text.length / 2);
    length >= PREFIX_MIN;
    length = Math.floor(length / 2)
  ) {
    prefixes.push(text.slice(0, length));
  }

  return prefixes;
};

type EmbedBatch = (values: readonly string[]) => Promise<number[][]>;

const embedAlone = async (text: string, embedBatch: EmbedBatch) => {
  for (const prefix of prefixesOf(text)) {
    try {
      const [embedding] = await embedBatch([prefix]);

      return embedding ?? null;
    } catch (error) {
      if (!refusedInput.safeParse(error).success) {
        throw error;
      }
    }
  }

  return null;
};

export const embedApart = async (texts: readonly string[], embedBatch: EmbedBatch) => {
  try {
    return await embedBatch(texts);
  } catch (error) {
    if (!refusedInput.safeParse(error).success) {
      throw error;
    }
  }

  const embeddings: (number[] | null)[] = [];

  for (const text of texts) {
    embeddings.push(await embedAlone(text, embedBatch));
  }

  return embeddings;
};

const gatewayBatch = async (values: readonly string[]) => {
  const { embeddings } = await embedMany({
    dimensions: MEANING_DIMENSIONS,
    maxRetries: 1,
    model: GATEWAY_MODEL,
    values: values.map((value) => value.slice(0, MEANING_TEXT_MAX)),
  });

  return embeddings;
};

export const embedTexts = async (texts: readonly string[]) => {
  if (texts.length === 0) {
    return [];
  }

  if (!gatewayReachable()) {
    return texts.map(hashedEmbedding);
  }

  return await embedApart(texts, gatewayBatch);
};
