import { knownBookmarks } from "./bookmark-queue.ts";
import type { BookmarkSource, FoundBookmark } from "./bookmark-queue.ts";

interface FoundPage {
  readonly found: readonly FoundBookmark[];
  /** What to ask the next page with, or undefined after the last. */
  readonly next: string | undefined;
}

/**
 * Reads pages of bookmarks, the last made first, until one holds a bookmark that is known already, and
 * answers those that aren't.
 */
export const findNew = async (
  userId: string,
  source: BookmarkSource,
  { pagesMax, read }: { pagesMax: number; read: (next?: string) => Promise<FoundPage> },
) => {
  const fresh: FoundBookmark[] = [];
  let next: string | undefined;

  for (let pages = 0; pages < pagesMax; pages += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each page names the next
    const page: FoundPage = await read(next);

    // oxlint-disable-next-line no-await-in-loop -- each page names the next
    const known = await knownBookmarks(
      userId,
      source,
      page.found.map(({ externalId }) => externalId),
    );

    fresh.push(...page.found.filter(({ externalId }) => !known.has(externalId)));
    ({ next } = page);

    if (known.size > 0 || next === undefined) {
      break;
    }
  }

  return fresh;
};
