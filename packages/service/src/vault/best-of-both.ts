import type { SearchHit, WordHit } from "./search.ts";

const RANK_DAMPING = 60;

/**
 * What a search by words and one by meaning found as one ranking, by reciprocal rank fusion
 * (https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking). A file both found adds up
 * its places. One that holds the words only far apart comes after the rest: a long text holds most
 * words of any question.
 */
export const bestOfBoth = (
  worded: readonly WordHit[],
  meant: readonly SearchHit[],
  limit: number,
) => {
  const found = new Map<string, { hit: SearchHit; score: number }>();

  const add = ({ lines, path }: SearchHit, score: number) => {
    const known = found.get(path);
    found.set(path, { hit: known?.hit ?? { lines, path }, score: (known?.score ?? 0) + score });
  };

  for (const hits of [worded.filter(({ isTogether }) => isTogether), meant]) {
    for (const [place, hit] of hits.entries()) {
      add(hit, 1 / (RANK_DAMPING + place + 1));
    }
  }

  for (const hit of worded) {
    add(hit, 0);
  }

  return [...found.values()]
    .toSorted((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ hit }) => hit) satisfies SearchHit[];
};
