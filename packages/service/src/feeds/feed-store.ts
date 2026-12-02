import { stubFields } from "@repo/contract/library/item-makes";
import { FEEDS_MAX, feedRowSchema } from "@repo/contract/library/feeds";
import type { FeedRow } from "@repo/contract/library/feeds";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { feed, job } from "@repo/db/library-schema";
import { and, asc, count, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import { askFills } from "../library/library-fills.ts";
import { mintLibraryId } from "../library/library-ids.ts";
import { landNewItems } from "../library/library-landing.ts";
import { parentOfTarget } from "../library/library-parents.ts";
import { refuse } from "../library/library-refusal.ts";
import type { WriteScope } from "../library/library-store.ts";
import type { ResolvedFeed } from "./feed-fetch.ts";
import type { FeedPost } from "./feed-read.ts";

const SEEN_MAX = 500;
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

export interface HeldFeed {
  readonly id: string;
  readonly source: string;
  readonly checkedAt: number | null;
  readonly parentId: string | null;
  readonly seen: readonly string[];
}

export const heldFeed = async (db: DbExecutor, accountId: string, feedId: string) => {
  const [row] = await db
    .select({
      checkedAt: feed.checkedAt,
      id: feed.id,
      parentId: feed.parentId,
      seen: feed.seen,
      source: feed.source,
    })
    .from(feed)
    .where(and(eq(feed.accountId, accountId), eq(feed.id, feedId)));

  return (row ?? null) satisfies HeldFeed | null;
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

  const landed = outcomes.flatMap((outcome, at) =>
    outcome.ok ? [{ ...outcome.value, cover: made[at]?.cover ?? null }] : [],
  );

  await askFills(scope, landed);

  return landed.length;
};

export const LIBRARY_FULL = "Your library is full, so new posts wait until there's room.";

export interface FeedCheck {
  readonly posts: readonly FeedPost[];
  readonly seen: readonly string[];
  readonly title: string | null;
  readonly failure: string | null;
}

export const keepCheck = async (scope: WriteScope, held: HeldFeed, check: FeedCheck) => {
  const [still] = await scope.tx
    .select({ id: feed.id })
    .from(feed)
    .where(and(eq(feed.accountId, scope.accountId), eq(feed.id, held.id)))
    .for("update");

  if (still === undefined) {
    return { landed: 0 };
  }

  const landed = await landPosts(scope, check.posts, held.parentId);

  await scope.tx
    .update(feed)
    .set({
      checkedAt: scope.now,
      failure: check.failure,
      landed: sql`${feed.landed} + ${landed}`,
      seen: check.seen.slice(0, SEEN_MAX),
      title: check.title ?? sql`${feed.title}`,
    })
    .where(and(eq(feed.accountId, scope.accountId), eq(feed.id, held.id)));
  await checkSoon(scope, held.id, CHECK_EVERY_MS);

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
