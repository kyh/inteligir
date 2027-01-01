import { getVaultDb } from "@repo/db/drizzle-client";
import { bookmark } from "@repo/db/drizzle-schema-vault";
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";

/** A bookmark that fails this often is left until the owner asks for a look. */
export const ATTEMPTS_MAX = 4;

const ROWS_AT_ONCE = 1000;

const UNSAVED = isNull(bookmark.savedAt);

const WAITING = and(UNSAVED, lt(bookmark.attempts, ATTEMPTS_MAX));

type NewBookmark = typeof bookmark.$inferInsert;

export type BookmarkSource = NewBookmark["source"];

/** A bookmark as its source tells of it. `post` is kept for the plugin that makes its note. */
export type FoundBookmark = Pick<
  NewBookmark,
  "bookmarkedAt" | "externalId" | "isOld" | "post" | "url"
>;

/** Takes bookmarks the first made first, and answers how many weren't known. */
export const addBookmarks = async (
  userId: string,
  source: BookmarkSource,
  found: readonly FoundBookmark[],
) => {
  const db = getVaultDb(userId);
  const rows = found.map((item) => ({ ...item, source }));

  const insert = (from: number) =>
    db
      .insert(bookmark)
      .values(rows.slice(from, from + ROWS_AT_ONCE))
      .onConflictDoNothing()
      .returning({ externalId: bookmark.externalId });

  if (rows.length === 0) {
    return 0;
  }

  const rest = Array.from({ length: Math.ceil(rows.length / ROWS_AT_ONCE) - 1 }, (_, index) =>
    insert((index + 1) * ROWS_AT_ONCE),
  );

  const added = await db.batch([insert(0), ...rest]);

  return added.flat().length;
};

/** Which of these were found before. */
export const knownBookmarks = async (
  userId: string,
  source: BookmarkSource,
  ids: readonly string[],
) => {
  const rows = await getVaultDb(userId)
    .select({ id: bookmark.externalId })
    .from(bookmark)
    .where(and(eq(bookmark.source, source), inArray(bookmark.externalId, [...ids])));

  return new Set(rows.map(({ id }) => id));
};

const SELECTED = {
  attempts: bookmark.attempts,
  bookmarkedAt: bookmark.bookmarkedAt,
  externalId: bookmark.externalId,
  isOld: bookmark.isOld,
  post: bookmark.post,
  source: bookmark.source,
  url: bookmark.url,
};

/** The next to save: those that never failed first, and of those the last bookmarked. */
export const waitingBookmarks = async (userId: string, limit: number) =>
  await getVaultDb(userId)
    .select(SELECTED)
    .from(bookmark)
    .where(WAITING)
    .orderBy(asc(bookmark.attempts), desc(bookmark.position))
    .limit(limit);

export type WaitingBookmark = Awaited<ReturnType<typeof waitingBookmarks>>[number];

const itself = ({ externalId, source }: WaitingBookmark) =>
  and(eq(bookmark.source, source), eq(bookmark.externalId, externalId));

export const markSaved = (userId: string, item: WaitingBookmark) =>
  getVaultDb(userId).update(bookmark).set({ post: null, savedAt: new Date() }).where(itself(item));

export const markFailed = async (userId: string, item: WaitingBookmark) => {
  await getVaultDb(userId)
    .update(bookmark)
    .set({ attempts: sql`${bookmark.attempts} + 1` })
    .where(itself(item));
};

/** Gives what was given up on another chance. */
export const retryFailed = async (userId: string) => {
  await getVaultDb(userId)
    .update(bookmark)
    .set({ attempts: 0 })
    .where(and(UNSAVED, gte(bookmark.attempts, 1)));
};

export const countUnsaved = async (userId: string) => {
  const [row] = await getVaultDb(userId)
    .select({
      all: count(),
      waiting: sql<number>`count(*) filter (where ${bookmark.attempts} < ${ATTEMPTS_MAX})`.mapWith(
        Number,
      ),
    })
    .from(bookmark)
    .where(UNSAVED);

  const { all = 0, waiting = 0 } = row ?? {};

  return { failed: all - waiting, waiting };
};
