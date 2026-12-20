import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, fileMeaning } from "@repo/db/workspace-schema";
import { CONTAINER_KINDS } from "@repo/contract/files/file-kind";
import { and, asc, cosineDistance, eq, inArray, isNull, lt, ne, not, sql } from "drizzle-orm";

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
        not(inArray(file.kind, [...CONTAINER_KINDS])),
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

export const nearWords = async (
  db: DbExecutor,
  accountId: string,
  words: string,
  limit: number,
) => {
  const [embedding = null] = await embedTexts([words]);

  return embedding === null
    ? []
    : await nearestIds(db, accountId, embedding, { except: null, limit });
};
