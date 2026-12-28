import { isTextPath } from "./note-path.ts";
import type { VaultFiles } from "./vault-files.ts";

interface SearchHit {
  readonly path: string;
  /** Up to three lines that hold a searched word, each cut around it. */
  readonly lines: readonly string[];
}

const LINES_A_HIT = 3;
const LINE_MAX = 200;
const FILE_MAX_BYTES = 2_000_000;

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

const scoreOf = (vaultPath: string, text: string, words: readonly string[]) => {
  const folded = text.toLowerCase();
  const name = vaultPath.toLowerCase();
  let score = 0;

  for (const word of words) {
    const inName = name.includes(word);
    const inText = folded.split(word).length - 1;

    if (!inName && inText === 0) {
      return 0;
    }

    score += (inName ? 10 : 0) + Math.min(inText, 10);
  }

  return score;
};

/** Files whose name and text together hold every word, the best match first. */
export const searchVault = (
  files: VaultFiles,
  { folder, limit, query }: { folder: string; limit: number; query: string },
) => {
  const words = wordsOf(query);

  if (words.length === 0) {
    return [] satisfies SearchHit[];
  }

  const inFolder = files
    .list()
    .filter((file) => folder === "" || file.path.startsWith(`${folder}/`));

  const scored = inFolder.flatMap((file) => {
    let text = "";

    if (isTextPath(file.path) && file.bytes <= FILE_MAX_BYTES) {
      try {
        ({ text } = files.readText(file.path));
      } catch {
        // Gone or unreadable since it was listed: its name still counts.
      }
    }

    const score = scoreOf(file.path, text, words);

    if (score === 0) {
      return [];
    }

    const lines = text
      .split("\n")
      .filter((line) => words.some((word) => line.toLowerCase().includes(word)))
      .slice(0, LINES_A_HIT)
      .map((line) => cutAround(line, words));

    return [{ lines, modified: file.modifiedAt.getTime(), path: file.path, score }];
  });

  return scored
    .toSorted((a, b) => b.score - a.score || b.modified - a.modified)
    .slice(0, limit)
    .map(({ lines, path }) => ({ lines, path }) satisfies SearchHit);
};
