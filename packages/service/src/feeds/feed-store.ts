import { stubFields } from "@repo/contract/library/item-makes";
import { FEEDS_MAX, feedRowSchema } from "@repo/contract/library/feeds";
import type { FeedRow } from "@repo/contract/library/feeds";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { feed, job } from "@repo/db/library-schema";
import { and, asc, count, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { mintLibraryId } from "../library/library-ids.ts";
import { landNewItems } from "../library/library-landing.ts";
import { parentOfTarget } from "../library/library-parents.ts";
import { refuse } from "../library/library-refusal.ts";
import type { WriteScope } from "../library/library-store.ts";
import type { ResolvedFeed } from "./feed-fetch.ts";
import type { FeedPost } from "./feed-read.ts";

const SEEN_MAX = 500;
const FIRST_TAKE = 10;
const LATER_TAKE = 50;
const CHECK_EVERY_MS = 60 * 60_000;

export const feedJobSchema = z.strictObject({ feedId: z.string().min(1).max(128) });

const feedJobId = (feedId: string) => `feed:${feedId}`;

const ROW = {
  addedAt: feed.addedAt,
  address: feed.address,
  checkedAt: feed.checkedAt,
  failure: feed.failure,
  id: feed.id,
  kind: feed.kind,
  landed: feed.landed,
  parentId: feed.parentId,
  title: feed.title,
};

export const listFeeds = async (db: DbExecutor, accountId: string) => {
  const rows = await db
    .select(ROW)
    .from(feed)
    .where(eq(feed.accountId, accountId))
    .orderBy(asc(sql`lower(${feed.title})`), asc(feed.id));

  return { feeds: rows.map((row) => feedRowSchema.parse(row)) };
};

export const followedSchema = z.discriminatedUnion("kind", [
  z.object({ created: z.boolean(), feed: feedRowSchema, kind: z.literal("followed") }),
  z.object({ kind: z.literal("full") }),
]);

type Followed = z.input<typeof followedSchema>;

const checkSoon = async (scope: WriteScope, feedId: string, afterMs: number) => {
  await scope.askJobs([{ afterMs, id: feedJobId(feedId), kind: "feed", payload: { feedId } }]);
};

const parentFor = async (scope: WriteScope, parentId: string | null) =>
  parentId === null
    ? null
    : ((await parentOfTarget(scope, { id: parentId }, [
        { id: mintLibraryId(scope.now), kind: "link" },
      ])) ?? null);

export const followFeed = async (
  scope: WriteScope,
  resolved: ResolvedFeed,
  parentId: string | null,
) => {
  const parent = await parentFor(scope, parentId);

  const [held] = await scope.tx
    .select(ROW)
    .from(feed)
    .where(and(eq(feed.accountId, scope.accountId), eq(feed.source, resolved.source)));

  if (held !== undefined) {
    await scope.tx
      .update(feed)
      .set({ parentId: parent })
      .where(and(eq(feed.accountId, scope.accountId), eq(feed.id, held.id)));

    return {
      created: false,
      feed: feedRowSchema.parse({ ...held, parentId: parent }),
      kind: "followed",
    } satisfies Followed;
  }

  const [counted] = await scope.tx
    .select({ feeds: count() })
    .from(feed)
    .where(eq(feed.accountId, scope.accountId));

  if ((counted?.feeds ?? 0) >= FEEDS_MAX) {
    return { kind: "full" } satisfies Followed;
  }

  const row = {
    addedAt: scope.now,
    address: resolved.address,
    checkedAt: null,
    failure: null,
    id: mintLibraryId(scope.now),
    kind: resolved.kind,
    landed: 0,
    parentId: parent,
    title: resolved.feed.title,
  } satisfies FeedRow;

  await scope.tx
    .insert(feed)
    .values({ ...row, accountId: scope.accountId, seen: [], source: resolved.source });
  await checkSoon(scope, row.id, 0);

  return { created: true, feed: row, kind: "followed" } satisfies Followed;
};

export const fileFeed = async (scope: WriteScope, feedId: string, parentId: string | null) => {
  const parent = await parentFor(scope, parentId);

  const [filed] = await scope.tx
    .update(feed)
    .set({ parentId: parent })
    .where(and(eq(feed.accountId, scope.accountId), eq(feed.id, feedId)))
    .returning(ROW);

  return { feed: feedRowSchema.parse(filed ?? refuse({ kind: "not-found" })) };
};

export const unfollowFeed = async (scope: WriteScope, feedId: string) => {
  const removed = await scope.tx
    .delete(feed)
    .where(and(eq(feed.accountId, scope.accountId), eq(feed.id, feedId)))
    .returning({ id: feed.id });

  await scope.tx
    .delete(job)
    .where(and(eq(job.accountId, scope.accountId), eq(job.id, feedJobId(feedId))));

  return { removed: removed.length > 0 };
};

export const checkFeedNow = async (scope: WriteScope, feedId: string) => {
  const [held] = await scope.tx
    .select({ id: feed.id })
    .from(feed)
    .where(and(eq(feed.accountId, scope.accountId), eq(feed.id, feedId)));

  if (held === undefined) {
    return refuse({ kind: "not-found" });
  }

  await checkSoon(scope, feedId, 0);

  return { asked: true } as const;
};

export const feedSource = async (db: DbExecutor, accountId: string, feedId: string) => {
  const [row] = await db
    .select({ source: feed.source })
    .from(feed)
    .where(and(eq(feed.accountId, accountId), eq(feed.id, feedId)));

  return row?.source ?? null;
};

const liveParent = async (scope: WriteScope, parentId: string | null) => {
  if (parentId === null) {
    return null;
  }

  const kept = await scope.attempt(async (nested) => await parentFor(nested, parentId));

  return kept.ok ? kept.value : null;
};

const landPosts = async (
  scope: WriteScope,
  posts: readonly FeedPost[],
  parentId: string | null,
) => {
  if (posts.length === 0) {
    return 0;
  }

  const parent = await liveParent(scope, parentId);

  const made = posts.map((post, at) => ({
    blocks: [],
    cover: post.cover,
    fields: {
      ...stubFields({
        parentId: parent,
        savedAt: scope.now - at,
        tags: [],
        title: post.title,
        url: post.url,
      }),
      description: post.summary,
    },
    id: mintLibraryId(scope.now - at),
  }));

  const outcomes = await landNewItems(scope, made);

  return outcomes.filter((outcome) => outcome.ok).length;
};

const unlisted = (seen: readonly string[], posts: readonly FeedPost[]) => {
  const known = new Set(seen);
  const keys = posts.map((post) => post.key);
  const listed = new Set(keys);

  return {
    posts: posts
      .filter((post) => !known.has(post.key))
      .slice(0, seen.length === 0 ? FIRST_TAKE : LATER_TAKE),
    seen: [...keys, ...seen.filter((key) => !listed.has(key))].slice(0, SEEN_MAX),
  };
};

export type FeedCheck =
  | { readonly kind: "listed"; readonly posts: readonly FeedPost[]; readonly title: string }
  | { readonly kind: "failed"; readonly sentence: string };

export const keepCheck = async (scope: WriteScope, feedId: string, check: FeedCheck) => {
  const thisFeed = and(eq(feed.accountId, scope.accountId), eq(feed.id, feedId));

  const [row] = await scope.tx
    .select({ parentId: feed.parentId, seen: feed.seen })
    .from(feed)
    .where(thisFeed)
    .for("update");

  if (row === undefined) {
    return { landed: 0 };
  }

  await checkSoon(scope, feedId, CHECK_EVERY_MS);

  if (check.kind === "failed") {
    await scope.tx
      .update(feed)
      .set({ checkedAt: scope.now, failure: check.sentence })
      .where(thisFeed);

    return { landed: 0 };
  }

  const fresh = unlisted(row.seen, check.posts);
  const landed = await landPosts(scope, fresh.posts, row.parentId);

  await scope.tx
    .update(feed)
    .set({
      checkedAt: scope.now,
      failure: null,
      landed: sql`${feed.landed} + ${landed}`,
      seen: fresh.seen,
      title: check.title,
    })
    .where(thisFeed);

  return { landed };
};

export const askMissingChecks = async (db: DbExecutor, now: number) => {
  const orphans = await db
    .select({ accountId: feed.accountId, id: feed.id })
    .from(feed)
    .leftJoin(job, and(eq(job.accountId, feed.accountId), eq(job.id, sql`'feed:' || ${feed.id}`)))
    .where(isNull(job.id));

  if (orphans.length > 0) {
    await db
      .insert(job)
      .values(
        orphans.map(({ accountId, id }) => ({
          accountId,
          createdAt: now,
          id: feedJobId(id),
          kind: "feed" as const,
          payload: { feedId: id },
          runAt: now,
        })),
      )
      .onConflictDoNothing();
  }

  return orphans.length;
};
