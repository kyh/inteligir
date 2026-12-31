import { getSiteDb, getVaultDb } from "@repo/db/drizzle-client";
import { bookmarkRun } from "@repo/db/drizzle-schema-site";
import { connection } from "@repo/db/drizzle-schema-vault";
import { noteArticle } from "@repo/page-reader/note-article";
import { and, asc, eq, isNull, lte, or } from "drizzle-orm";

import { startBackground } from "../background.ts";
import { errorFields } from "../log.ts";
import { fetchPage } from "../pages/page-fetch.ts";
import type { PageFetch } from "../pages/page-fetch.ts";
import { keptArticle, webPage } from "../pages/web-page.ts";
import { fetchXEmbed, xPostUrl } from "../pages/x-post.ts";
import { keepPage } from "../vault/notes.ts";
import {
  addXPosts,
  ATTEMPTS_MAX,
  hasXPosts,
  knownXPosts,
  markFailed,
  markSaved,
  retryFailed,
  waitingBookmarks,
} from "./bookmark-queue.ts";
import type { FoundPost, WaitingBookmark } from "./bookmark-queue.ts";
import { readXBookmarks } from "./x-api.ts";
import type { XBookmarksPage } from "./x-api.ts";
import { waitingPost, waitingPostSchema } from "./x-bookmark.ts";
import { keepXRefusal, xSignIn } from "./x-connection.ts";
import { XRefusalError } from "./x-refusal-error.ts";

const MINUTE_MS = 60_000;

// WARNING: longer than Vercel lets a function run, so a run cut short never overlaps the next.
const LEASE_MS = 6 * MINUTE_MS;

const SAVING_MS = 3 * MINUTE_MS;

// WARNING: with one person's saving after it, this stays within the 5 minutes Vercel lets a function run.
const STARTING_MS = MINUTE_MS;

// WARNING: less than the schedule's hour, which Vercel moves by up to 15 minutes each time.
const NEXT_MS = 30 * MINUTE_MS;

const X_PAGES_MAX = 10;

const FIRST_X_PAGE = 100;

// WARNING: X charges once a day for each post a page answers, new or not.
const X_PAGE = 20;

const RUN_MAX = 500;

const AT_ONCE = 3;

const claimRun = async (userId: string, asked: boolean) => {
  const now = new Date();
  const claimed = { dueAt: now, runningUntil: new Date(now.getTime() + LEASE_MS) };
  const idle = or(isNull(bookmarkRun.runningUntil), lte(bookmarkRun.runningUntil, now));

  const rows = await getSiteDb()
    .insert(bookmarkRun)
    .values({ ...claimed, userId })
    .onConflictDoUpdate({
      set: claimed,
      setWhere: asked ? idle : and(idle, lte(bookmarkRun.dueAt, now)),
      target: bookmarkRun.userId,
    })
    .returning({ userId: bookmarkRun.userId });

  return rows.length > 0;
};

const endRun = async (userId: string) => {
  await getSiteDb()
    .update(bookmarkRun)
    .set({ dueAt: new Date(Date.now() + NEXT_MS), runningUntil: null })
    .where(eq(bookmarkRun.userId, userId));
};

export const isSyncing = async (userId: string) => {
  const [run] = await getSiteDb()
    .select({ until: bookmarkRun.runningUntil })
    .from(bookmarkRun)
    .where(eq(bookmarkRun.userId, userId));

  return run !== undefined && run.until !== null && run.until > new Date();
};

const newXPosts = async (userId: string, signIn: { accessToken: string; userId: string }) => {
  const count = (await hasXPosts(userId)) ? X_PAGE : FIRST_X_PAGE;
  const found: FoundPost[] = [];
  let next: string | undefined;

  for (let pages = 0; pages < X_PAGES_MAX; pages += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each page names the next
    const page: XBookmarksPage = await readXBookmarks({ ...signIn, count, next });

    // oxlint-disable-next-line no-await-in-loop -- each page names the next
    const known = await knownXPosts(
      userId,
      page.data.map(({ id }) => id),
    );

    found.push(
      ...page.data
        .filter(({ id }) => !known.has(id))
        .map((post) => ({
          id: post.id,
          post: waitingPost(post, page.includes.media),
          url: xPostUrl(post.id),
        })),
    );

    next = page.meta.next_token;

    if (known.size > 0 || next === undefined) {
      break;
    }
  }

  return found;
};

const collectFromX = async (userId: string) => {
  try {
    const signIn = await xSignIn(userId);

    if (signIn === null) {
      return;
    }

    await addXPosts(userId, await newXPosts(userId, signIn));
    await getVaultDb(userId)
      .update(connection)
      .set({ checkedAt: new Date(), problem: null })
      .where(eq(connection.source, "x"));
  } catch (error) {
    if (!(error instanceof XRefusalError)) {
      throw error;
    }

    console.error({ event: "x-bookmarks-refused", ...errorFields(error) });
    await keepXRefusal(userId, error);
  }
};

const pageFromX = async (fetch: PageFetch, item: WaitingBookmark) => {
  const { html, published, title } = waitingPostSchema.parse(item.post);
  const embed = await fetchXEmbed(fetch, item.externalId);
  const url = embed?.url ?? item.url;

  return {
    ...(await keptArticle(fetch, await noteArticle(html, url))),
    author: embed?.author,
    published,
    tags: [],
    title: title === "" ? `Post by ${embed?.author ?? "someone on X"}` : title,
    url,
  };
};

const pageFromTikTok = async (fetch: PageFetch, item: WaitingBookmark) => {
  const page = await webPage(fetch, {
    article: "",
    savedAt: item.bookmarkedAt?.toISOString(),
    tags: [],
    title: "",
    url: item.url,
  });

  if (page.article === "" && item.attempts < ATTEMPTS_MAX - 1) {
    throw new Error("TikTok didn't show the video");
  }

  return page;
};

const savedPage = async (fetch: PageFetch, item: WaitingBookmark) => {
  switch (item.source) {
    case "tiktok": {
      return await pageFromTikTok(fetch, item);
    }

    case "x": {
      return await pageFromX(fetch, item);
    }

    default: {
      return item.source satisfies never;
    }
  }
};

const saveWaiting = async (userId: string, fetch: PageFetch) => {
  const until = performance.now() + SAVING_MS;
  const waiting = await waitingBookmarks(userId, RUN_MAX);

  const work = async () => {
    for (let item = waiting.shift(); item !== undefined; item = waiting.shift()) {
      if (performance.now() > until) {
        return;
      }

      try {
        // oxlint-disable-next-line no-await-in-loop -- each worker takes one at a time
        await keepPage(userId, await savedPage(fetch, item));
        // oxlint-disable-next-line no-await-in-loop -- each worker takes one at a time
        await markSaved(userId, item);
      } catch (error) {
        console.error({ event: "bookmark-failed", source: item.source, ...errorFields(error) });
        // oxlint-disable-next-line no-await-in-loop -- each worker takes one at a time
        await markFailed(userId, item);
      }
    }
  };

  await Promise.all(Array.from({ length: AT_ONCE }, work));
};

/**
 * Brings a person's new bookmarks into their vault. Does nothing while another run of theirs is on,
 * nor before the next is due unless they asked.
 */
export const syncBookmarks = async (
  userId: string,
  { asked, fetch = fetchPage }: { asked: boolean; fetch?: PageFetch },
) => {
  if (!(await claimRun(userId, asked))) {
    return;
  }

  try {
    if (asked) {
      await retryFailed(userId);
    }

    await collectFromX(userId);
    await saveWaiting(userId, fetch);
  } finally {
    await endRun(userId);
  }
};

/**
 * Brings in the bookmarks of everyone whose next run is due, who waited longest first. Whoever it has
 * no time for is first in line at the next.
 */
export const syncDueBookmarks = async () => {
  const until = performance.now() + STARTING_MS;

  const due = await getSiteDb()
    .select({ userId: bookmarkRun.userId })
    .from(bookmarkRun)
    .where(lte(bookmarkRun.dueAt, new Date()))
    .orderBy(asc(bookmarkRun.dueAt));

  for (const { userId } of due) {
    if (performance.now() > until) {
      return;
    }

    // oxlint-disable-next-line no-await-in-loop -- one person's run at a time, as one function has to do them all
    await syncBookmarks(userId, { asked: false });
  }
};

/** Starts a run its owner asked for, and answers without waiting for it. */
export const startBookmarkSync = (userId: string) => {
  startBackground(async () => {
    await syncBookmarks(userId, { asked: true });
  }, "sync-bookmarks");
};
