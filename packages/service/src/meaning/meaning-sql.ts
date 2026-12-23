import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, fileMeaning } from "@repo/db/workspace-schema";
import { and, asc, cosineDistance, eq, isNull, lt, ne, sql } from "drizzle-orm";

import { embedTexts } from "./embedder.ts";

const NEAR_DISTANCE_MAX = 0.75;

interface Near {
  readonly limit: number;
  readonly except: string | null;
}

const nearestIds = async (
  db: DbExecutor,
  accountId: string,
  embedding: readonly number[],
  { except, limit }: Near,
) => {
  const distance = cosineDistance(fileMeaning.embedding, [...embedding]);

  // An attachment's meaning finds the file that owns it, as a saved page's article finds the page.
  const shown = sql<string>`coalesce(${file.ownerId}, ${file.id})`;

  const rows = await db
    .select({ id: shown })
    .from(fileMeaning)
    .innerJoin(
      file,
      and(eq(file.accountId, fileMeaning.accountId), eq(file.id, fileMeaning.fileId)),
    )
    .where(
      and(
        eq(fileMeaning.accountId, accountId),
        isNull(file.deletedAt),
        ne(file.kind, "folder"),
        except === null ? undefined : ne(shown, except),
        lt(distance, NEAR_DISTANCE_MAX),
      ),
    )
    .orderBy(asc(distance), asc(file.id))
    // A page and its article can both be near: enough rows that folding them still fills the page.
    .limit(limit * 2);

  return [...new Set(rows.map(({ id }) => id))].slice(0, limit);
};

export const nearFile = async (db: DbExecutor, accountId: string, id: string, limit: number) => {
  const [own] = await db
    .select({ embedding: fileMeaning.embedding })
    .from(fileMeaning)
    .where(and(eq(fileMeaning.accountId, accountId), eq(fileMeaning.fileId, id)));

  return own === undefined
    ? []
    : await nearestIds(db, accountId, own.embedding, { except: id, limit });
};

// A model that can't answer costs a search its near matches, never the ones that hold the words.
const embeddingOf = async (db: DbExecutor, accountId: string, words: string) => {
  try {
    const embeddings = await embedTexts(db, accountId, [words]);

    return embeddings?.[0] ?? null;
  } catch (error) {
    console.warn({ error: String(error), event: "meaning-search-failed" });

    return null;
  }
};

export const nearWords = async (
  db: DbExecutor,
  accountId: string,
  words: string,
  limit: number,
) => {
  const embedding = await embeddingOf(db, accountId, words);

  return embedding === null
    ? []
    : await nearestIds(db, accountId, embedding, { except: null, limit });
};
