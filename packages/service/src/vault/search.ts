import { getVaultDb } from "@repo/db/drizzle-client";
import { vaultFile } from "@repo/db/drizzle-schema-vault";
import { and, desc, isNotNull, sql } from "drizzle-orm";

import { findFile, FOLDED_TEXT } from "./vault-store.ts";

interface SearchHit {
  readonly path: string;
  readonly lines: readonly string[];
}

const LINES_A_HIT = 3;
const LINE_MAX = 200;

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

const worthOf = (word: string) =>
  sql`case when instr(${vaultFile.name}, ${word}) > 0 then 10 else 0 end
    + min(10, (length(${FOLDED_TEXT}) - length(replace(${FOLDED_TEXT}, ${word}, ''))) / length(${word}))`;

const linesHolding = (text: string, words: readonly string[]) =>
  text
    .split("\n")
    .filter((line) => words.some((word) => line.toLowerCase().includes(word)))
    .slice(0, LINES_A_HIT)
    .map((line) => cutAround(line, words));

/** Files whose name and text together hold every word, the best match first. */
export const searchVault = async (
  userId: string,
  { folder, limit, query }: { folder: string; limit: number; query: string },
) => {
  const words = wordsOf(query);

  if (words.length === 0) {
    return [] satisfies SearchHit[];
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

      return { lines: linesHolding(file?.text ?? "", words), path } satisfies SearchHit;
    }),
  );
};
