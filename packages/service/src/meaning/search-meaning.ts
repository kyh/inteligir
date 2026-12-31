import { db } from "@repo/db/drizzle-client";
import { meaning, notePassage, noteReading, vaultFile } from "@repo/db/drizzle-schema";
import { and, asc, avg, cosineDistance, eq, isNotNull, lt, ne, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

import { errorFields } from "../log.ts";
import { embedTexts } from "./embed.ts";
import { ModelRefusalError } from "./model-refusal-error.ts";

const ASK_MS = 5000;

// WARNING: these fit the model in embed.ts: another one puts texts on a subject nearer or further apart.
const FARTHEST_ANSWER = 0.7;
const FARTHEST_RELATED = 0.6;

const PASSAGE_SHOWN = 200;

const HALF_CHARACTER = /\p{Surrogate}$/u;

interface NoteNear {
  readonly passage: string;
  readonly path: string;
}

const shown = (passage: string) => {
  const line = passage.replaceAll(/\s+/gu, " ").trim();

  return line.length > PASSAGE_SHOWN
    ? `${line.slice(0, PASSAGE_SHOWN).replace(HALF_CHARACTER, "")}…`
    : line;
};

interface Near {
  readonly farthest: number;
  readonly limit: number;
  readonly to: Parameters<typeof cosineDistance>[1];
  readonly where: SQL | undefined;
}

const notesNear = async (userId: string, { farthest, limit, to, where }: Near) => {
  const distance = cosineDistance(notePassage.embedding, to).mapWith(Number).as("distance");

  const nearest = db
    .selectDistinctOn([notePassage.path], {
      distance,
      passage: notePassage.text,
      path: notePassage.path,
    })
    .from(notePassage)
    .innerJoin(
      vaultFile,
      and(eq(vaultFile.userId, notePassage.userId), eq(vaultFile.path, notePassage.path)),
    )
    .where(and(eq(notePassage.userId, userId), isNotNull(vaultFile.hash), where))
    .orderBy(asc(notePassage.path), asc(distance))
    .as("nearest");

  const rows = await db
    .select({ passage: nearest.passage, path: nearest.path })
    .from(nearest)
    .where(lt(nearest.distance, farthest))
    .orderBy(asc(nearest.distance))
    .limit(limit);

  return rows.map(({ passage, path }) => ({ passage: shown(passage), path })) satisfies NoteNear[];
};

export const hasMeaning = async (userId: string) =>
  (await db.$count(meaning, eq(meaning.userId, userId))) > 0;

/**
 * Notes that mean what `query` asks, the nearest first. None when the person has this off or the
 * model gives no answer: a search by words then stands alone.
 */
export const searchMeaning = async (
  userId: string,
  { folder, limit, query }: { folder: string; limit: number; query: string },
) => {
  if (!(await hasMeaning(userId))) {
    return [] satisfies NoteNear[];
  }

  try {
    const [to] = await embedTexts([query], ASK_MS);

    return to === undefined
      ? []
      : await notesNear(userId, {
          farthest: FARTHEST_ANSWER,
          limit,
          to,
          where: folder === "" ? undefined : sql`starts_with(${notePassage.path}, ${`${folder}/`})`,
        });
  } catch (error) {
    if (!(error instanceof ModelRefusalError)) {
      throw error;
    }

    console.error({ event: "meaning-not-searched", ...errorFields(error) });

    return [];
  }
};

/** Notes on what the note at `path` is about, the nearest first, or null while it is still unread. */
export const notesRelatedTo = async (userId: string, path: string, limit: number) => {
  const isThis = and(eq(notePassage.userId, userId), eq(notePassage.path, path));

  if (
    (await db.$count(
      noteReading,
      and(eq(noteReading.userId, userId), eq(noteReading.path, path)),
    )) === 0
  ) {
    return null;
  }

  const middle = db
    .select({ of: avg(notePassage.embedding) })
    .from(notePassage)
    .where(isThis);

  return await notesNear(userId, {
    farthest: FARTHEST_RELATED,
    limit,
    to: middle,
    where: ne(notePassage.path, path),
  });
};
