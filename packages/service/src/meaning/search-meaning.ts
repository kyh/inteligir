import { getVaultDb } from "@repo/db/drizzle-client";
import { meaning, notePassage, noteReading, vaultFile } from "@repo/db/drizzle-schema-vault";
import { and, asc, eq, isNotNull, lt, ne, sql } from "drizzle-orm";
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
  readonly isWhole: boolean;
  readonly limit: number;
  readonly to: SQL;
  readonly where: SQL | undefined;
}

const notesNear = async (userId: string, { farthest, isWhole, limit, to, where }: Near) => {
  const db = getVaultDb(userId);

  const distance = sql<number>`min(vector_distance_cos(${notePassage.embedding}, ${to}))`.as(
    "distance",
  );

  // WARNING: beside a `min`, SQLite answers the other columns from the row that has it.
  const nearest = db
    .select({ distance, path: notePassage.path, position: notePassage.position })
    .from(notePassage)
    .innerJoin(vaultFile, eq(vaultFile.path, notePassage.path))
    .where(and(isNotNull(vaultFile.hash), where))
    .groupBy(notePassage.path)
    .as("nearest");

  const middle = sql`vector_distance_cos(${noteReading.middle}, ${to})`;

  const far = isWhole
    ? sql`(${nearest.distance} + coalesce(${middle}, ${nearest.distance})) / 2`
    : sql`${nearest.distance}`;

  const rows = await db
    .select({ passage: notePassage.text, path: nearest.path })
    .from(nearest)
    .innerJoin(
      notePassage,
      and(eq(notePassage.path, nearest.path), eq(notePassage.position, nearest.position)),
    )
    .leftJoin(noteReading, eq(noteReading.path, nearest.path))
    .where(lt(far, farthest))
    .orderBy(asc(far))
    .limit(limit);

  return rows.map(({ passage, path }) => ({ passage: shown(passage), path })) satisfies NoteNear[];
};

const hasMeaning = async (userId: string) => (await getVaultDb(userId).$count(meaning)) > 0;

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
          isWhole: false,
          limit,
          to: sql`${sql.param(to, notePassage.embedding)}`,
          where:
            folder === ""
              ? undefined
              : sql`substr(${notePassage.path}, 1, ${folder.length + 1}) = ${`${folder}/`}`,
        });
  } catch (error) {
    if (!(error instanceof ModelRefusalError)) {
      throw error;
    }

    console.error({ event: "meaning-not-searched", ...errorFields(error) });

    return [];
  }
};

/**
 * Notes on what the note at `path` is about, the nearest first, or null while it is still unread. One
 * that is about something else and touches on this in a single passage comes after those that are
 * about it throughout.
 */
export const notesRelatedTo = async (userId: string, path: string, limit: number) => {
  const [reading] = await getVaultDb(userId)
    .select({ hash: noteReading.hash })
    .from(noteReading)
    .where(eq(noteReading.path, path));

  if (reading === undefined || reading.hash === "") {
    return null;
  }

  return await notesNear(userId, {
    farthest: FARTHEST_RELATED,
    isWhole: true,
    limit,
    to: sql`(select ${noteReading.middle} from ${noteReading} where ${eq(noteReading.path, path)})`,
    where: ne(notePassage.path, path),
  });
};
