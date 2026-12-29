import type { TikTokLink } from "@repo/contract/connections/connections-schema";
import { VIDEO_LINK } from "@repo/contract/connections/connections-schema";
import { db } from "@repo/db/drizzle-client";
import { bookmark } from "@repo/db/drizzle-schema";
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";

import type { WaitingPost } from "./x-bookmark.ts";

/** A bookmark that fails this often is left until the owner asks for a sync. */
export const ATTEMPTS_MAX = 4;

const ROWS_AT_ONCE = 1000;

const UNSAVED = isNull(bookmark.savedAt);

const WAITING = and(UNSAVED, lt(bookmark.attempts, ATTEMPTS_MAX));

type NewBookmark = typeof bookmark.$inferInsert;

const addNew = async (rows: readonly NewBookmark[]) =>
  await db.transaction(async (tx) => {
    let added = 0;

    for (let at = 0; at < rows.length; at += ROWS_AT_ONCE) {
      // oxlint-disable-next-line no-await-in-loop -- one transaction does one thing at a time
      const some = await tx
        .insert(bookmark)
        .values(rows.slice(at, at + ROWS_AT_ONCE))
        .onConflictDoNothing()
        .returning({ externalId: bookmark.externalId });

      added += some.length;
    }

    return added;
  });

const oldestFirst = (a: TikTokLink, b: TikTokLink) =>
  (a.bookmarkedAt ?? "").localeCompare(b.bookmarkedAt ?? "");

export const addTikTokLinks = async (userId: string, links: readonly TikTokLink[]) =>
  await addNew(
    links.toSorted(oldestFirst).flatMap(({ bookmarkedAt, url }) => {
      const externalId = VIDEO_LINK.exec(url)?.groups?.id;

      return externalId === undefined
        ? []
        : [
            {
              bookmarkedAt: bookmarkedAt === null ? null : new Date(bookmarkedAt),
              externalId,
              source: "tiktok",
              url,
              userId,
            } satisfies NewBookmark,
          ];
    }),
  );

export interface FoundPost {
  readonly id: string;
  readonly post: WaitingPost;
  readonly url: string;
}

/** Takes posts the last bookmarked first, as X answers them. */
export const addXPosts = async (userId: string, posts: readonly FoundPost[]) =>
  await addNew(
    posts
      .toReversed()
      .map(
        ({ id, post, url }) =>
          ({ externalId: id, post, source: "x", url, userId }) satisfies NewBookmark,
      ),
  );

const isX = (userId: string) => and(eq(bookmark.userId, userId), eq(bookmark.source, "x"));

/** Which of these X posts were found before. */
export const knownXPosts = async (userId: string, ids: readonly string[]) => {
  const rows = await db
    .select({ id: bookmark.externalId })
    .from(bookmark)
    .where(and(isX(userId), inArray(bookmark.externalId, [...ids])));

  return new Set(rows.map(({ id }) => id));
};

export const hasXPosts = async (userId: string) => (await db.$count(bookmark, isX(userId))) > 0;

const SELECTED = {
  attempts: bookmark.attempts,
  bookmarkedAt: bookmark.bookmarkedAt,
  externalId: bookmark.externalId,
  post: bookmark.post,
  source: bookmark.source,
  url: bookmark.url,
  userId: bookmark.userId,
};

/** The next to save: those that never failed first, and of those the last bookmarked. */
export const waitingBookmarks = async (userId: string, limit: number) =>
  await db
    .select(SELECTED)
    .from(bookmark)
    .where(and(eq(bookmark.userId, userId), WAITING))
    .orderBy(asc(bookmark.attempts), desc(bookmark.position))
    .limit(limit);

export type WaitingBookmark = Awaited<ReturnType<typeof waitingBookmarks>>[number];

const itself = ({ externalId, source, userId }: WaitingBookmark) =>
  and(
    eq(bookmark.userId, userId),
    eq(bookmark.source, source),
    eq(bookmark.externalId, externalId),
  );

export const markSaved = async (item: WaitingBookmark) => {
  await db.update(bookmark).set({ post: null, savedAt: new Date() }).where(itself(item));
};

export const markFailed = async (item: WaitingBookmark) => {
  await db
    .update(bookmark)
    .set({ attempts: sql`${bookmark.attempts} + 1` })
    .where(itself(item));
};

/** Gives what was given up on another chance. */
export const retryFailed = async (userId: string) => {
  await db
    .update(bookmark)
    .set({ attempts: 0 })
    .where(and(eq(bookmark.userId, userId), UNSAVED, gte(bookmark.attempts, 1)));
};

export const countUnsaved = async (userId: string) => {
  const [row] = await db
    .select({
      all: count(),
      waiting: sql<number>`count(*) filter (where ${bookmark.attempts} < ${ATTEMPTS_MAX})`.mapWith(
        Number,
      ),
    })
    .from(bookmark)
    .where(and(eq(bookmark.userId, userId), UNSAVED));

  const { all = 0, waiting = 0 } = row ?? {};

  return { failed: all - waiting, waiting };
};
