import type { DbExecutor } from "@repo/db/drizzle-client";
import { file, fileMeaning } from "@repo/db/workspace-schema";
import { CONTAINER_KINDS } from "@repo/contract/files/file-kind";
import { and, asc, cosineDistance, eq, inArray, isNull, lt, ne, not } from "drizzle-orm";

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

  const rows = await db
    .select({ id: file.id })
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
        isNull(file.ownerId),
        except === null ? undefined : ne(file.id, except),
        lt(distance, NEAR_DISTANCE_MAX),
      ),
    )
    .orderBy(asc(distance), asc(file.id))
    .limit(limit);

  return rows.map(({ id }) => id);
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
