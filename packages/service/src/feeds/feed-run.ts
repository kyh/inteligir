import type { JobRun } from "../library/job-queue.ts";
import { writeLibrary } from "../library/library-store.ts";
import type { LibraryWriter } from "../library/library-store.ts";
import { db } from "@repo/db/drizzle-client";
import { z } from "zod";

import { fetchPage } from "../fill/page-fetch.ts";
import type { PageFetch } from "../fill/page-fetch.ts";
import { fetchFeed, NOT_A_FEED_NOW } from "./feed-fetch.ts";
import type { FeedPost } from "./feed-read.ts";
import { feedJobSchema, heldFeed, keepCheck, LIBRARY_FULL } from "./feed-store.ts";
import type { FeedCheck, HeldFeed } from "./feed-store.ts";

const FIRST_TAKE = 10;
const LATER_TAKE = 50;

type FeedJob = z.infer<typeof feedJobSchema>;

const feedWriter = (accountId: string) =>
  ({ accountId, actor: { kind: "import" } }) satisfies LibraryWriter;

export const newPosts = (
  held: Pick<HeldFeed, "checkedAt" | "seen">,
  posts: readonly FeedPost[],
) => {
  const seen = new Set(held.seen);
  const fresh = posts.filter((post) => !seen.has(post.key));
  const take = held.checkedAt === null ? FIRST_TAKE : LATER_TAKE;
  const keys = posts.map((post) => post.key);

  return {
    posts: fresh.slice(0, take),
    seen: [...keys, ...held.seen.filter((key) => !keys.includes(key))],
  };
};

const checkOf = async (fetch: PageFetch, held: HeldFeed) => {
  const fetched = await fetchFeed(fetch, held.source);

  if (fetched.kind === "unreachable") {
    return {
      failure: fetched.sentence,
      posts: [],
      seen: held.seen,
      title: null,
    } satisfies FeedCheck;
  }

  if (fetched.feed === null) {
    return { failure: NOT_A_FEED_NOW, posts: [], seen: held.seen, title: null } satisfies FeedCheck;
  }

  return {
    ...newPosts(held, fetched.feed.posts),
    failure: null,
    title: fetched.feed.title,
  } satisfies FeedCheck;
};

const answerSchema = z.object({ landed: z.number() });

export const feedRun = (fetch: PageFetch) =>
  ({
    payload: feedJobSchema,
    run: async ({ feedId }, { accountId }) => {
      const held = await heldFeed(db, accountId, feedId);

      if (held === null) {
        return "done";
      }

      const check = await checkOf(fetch, held);

      const keep = async (kept: FeedCheck) =>
        await writeLibrary(
          feedWriter(accountId),
          { answer: answerSchema, opId: undefined },
          async (scope) => await keepCheck(scope, held, kept),
        );

      const kept = await keep(check);

      if (!kept.ok && kept.refusal.kind === "quota") {
        await keep({ ...check, failure: LIBRARY_FULL, posts: [], seen: held.seen });

        return "done";
      }

      return kept.ok ? "done" : "retry";
    },
    tries: { kind: "until-done" },
  }) satisfies JobRun<FeedJob>;

export const FEED_RUN = feedRun(fetchPage);
