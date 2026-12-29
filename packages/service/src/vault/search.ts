import { db } from "@repo/db/drizzle-client";
import { vaultFile } from "@repo/db/drizzle-schema";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";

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

const TEXT = sql`lower(coalesce(${vaultFile.text}, ''))`;

const holds = (word: string) =>
  sql`(position(${word} in lower(${vaultFile.path})) > 0 or position(${word} in ${TEXT}) > 0)`;

const worthOf = (word: string) =>
  sql`case when position(${word} in lower(${vaultFile.path})) > 0 then 10 else 0 end
    + least(10, (length(${TEXT}) - length(replace(${TEXT}, ${word}, ''))) / length(${word}))`;

/** Files whose name and text together hold every word, the best match first. */
export const searchVault = async (
  userId: string,
  { folder, limit, query }: { folder: string; limit: number; query: string },
) => {
  const words = wordsOf(query);

  if (words.length === 0) {
    return [] satisfies SearchHit[];
  }

  const inFolder = folder === "" ? undefined : sql`starts_with(${vaultFile.path}, ${`${folder}/`})`;

  const found = await db
    .select({ path: vaultFile.path, text: vaultFile.text })
    .from(vaultFile)
    .where(
      and(eq(vaultFile.userId, userId), isNotNull(vaultFile.hash), inFolder, ...words.map(holds)),
    )
    .orderBy(desc(sql.join(words.map(worthOf), sql` + `)), desc(vaultFile.modifiedAt))
    .limit(limit);

  return found.map(({ path, text }) => ({
    lines: (text ?? "")
      .split("\n")
      .filter((line) => words.some((word) => line.toLowerCase().includes(word)))
      .slice(0, LINES_A_HIT)
      .map((line) => cutAround(line, words)),
    path,
  })) satisfies SearchHit[];
};
