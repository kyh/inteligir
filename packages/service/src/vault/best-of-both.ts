import type { SearchHit } from "./search.ts";

const RANK_DAMPING = 60;

/**
 * Two rankings as one, by reciprocal rank fusion
 * (https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking). A file both found adds up its places, and shows the lines of the first list
 * that has it.
 */
export const bestOfBoth = (
  first: readonly SearchHit[],
  second: readonly SearchHit[],
  limit: number,
) => {
  const found = new Map<string, { hit: SearchHit; score: number }>();

  for (const hits of [first, second]) {
    for (const [place, hit] of hits.entries()) {
      const known = found.get(hit.path);
      const score = 1 / (RANK_DAMPING + place + 1);
      found.set(hit.path, { hit: known?.hit ?? hit, score: (known?.score ?? 0) + score });
    }
  }

  return [...found.values()]
    .toSorted((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ hit }) => hit) satisfies SearchHit[];
};
