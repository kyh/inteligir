import { getVaultDb } from "@repo/db/drizzle-client";
import { vaultFile } from "@repo/db/drizzle-schema-vault";
import { and, desc, isNotNull, sql } from "drizzle-orm";

import { passagesOf } from "../meaning/passages.ts";
import { findFile, FOLDED_TEXT } from "./vault-store.ts";

export interface SearchHit {
  readonly path: string;
  readonly lines: string[];
}

/** `isTogether` says that one passage, with the file's path, holds every word. */
export interface WordHit extends SearchHit {
  readonly isTogether: boolean;
}

const LINES_A_HIT = 3;
const LINE_MAX = 200;

const NAME_WORTH = 5;

const NOTE_LENGTH = 3000;

const TOP_LENGTH = 1000;

const wordsOf = (query: string) =>
  query
    .normalize("NFC")
    .toLowerCase()
    .split(/\s+/u)
    .filter((word) => word !== "");

const cutAround = (line: string, words: readonly string[]) => {
  const folded = line.toLowerCase();

  const first = Math.min(
    ...words.flatMap((word) => (folded.includes(word) ? [folded.indexOf(word)] : [])),
  );

  const start = Math.max(0, Math.min(first - 60, line.length - LINE_MAX));

  return line.slice(start, start + LINE_MAX).trim();
};

const holds = (word: string) =>
  sql`(instr(${vaultFile.name}, ${word}) > 0 or instr(${FOLDED_TEXT}, ${word}) > 0)`;

const timesIn = (word: string) =>
  sql`((length(${FOLDED_TEXT}) - length(replace(${FOLDED_TEXT}, ${word}, ''))) / length(${word}))`;

const worthOf = (word: string) =>
  sql`case when instr(${vaultFile.name}, ${word}) > 0 then ${NAME_WORTH} else 0 end
    + ${timesIn(word)} * 2.2 / (${timesIn(word)} + 0.3 + 0.9 * length(${FOLDED_TEXT}) / ${NOTE_LENGTH})`;

const heldIn = (text: string, words: readonly string[]) => {
  const folded = text.toLowerCase();

  return words.filter((word) => folded.includes(word)).length;
};

const linesHolding = (text: string, words: readonly string[]) =>
  text
    .split("\n")
    .map((line) => ({ held: heldIn(line, words), line }))
    .filter(({ held }) => held > 0)
    .toSorted((a, b) => b.held - a.held)
    .slice(0, LINES_A_HIT)
    .map(({ line }) => cutAround(line, words));

/**
 * Files whose name and text together hold every word, the best match first. A word is weighed as BM25
 * does (https://www.sqlite.org/fts5.html#the_bm25_function): each more time it is there counts for
 * less, and so does one in a long text.
 */
export const searchWords = async (
  userId: string,
  { folder, limit, query }: { folder: string; limit: number; query: string },
) => {
  const words = wordsOf(query);

  if (words.length === 0) {
    return [] satisfies WordHit[];
  }

  const start = `${folder}/`;

  const inFolder =
    folder === "" ? undefined : sql`substr(${vaultFile.path}, 1, length(${start})) = ${start}`;

  const found = await getVaultDb(userId)
    .select({ path: vaultFile.path })
    .from(vaultFile)
    .where(and(isNotNull(vaultFile.hash), inFolder, ...words.map(holds)))
    .orderBy(desc(sql.join(words.map(worthOf), sql` + `)), desc(vaultFile.modifiedAt))
    .limit(limit);

  // WARNING: each text is read on its own: Turso's server answers 10 MB at most.
  return await Promise.all(
    found.map(async ({ path }) => {
      const file = await findFile(userId, path);

      const text = file?.text ?? "";

      return {
        isTogether: [text.slice(0, TOP_LENGTH), ...passagesOf(text)].some(
          (passage) => heldIn(`${path}\n${passage}`, words) === words.length,
        ),
        lines: linesHolding(text, words),
        path,
      } satisfies WordHit;
    }),
  );
};
