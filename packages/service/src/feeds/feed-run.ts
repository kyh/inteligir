import type { JobRun } from "../library/job-queue.ts";
import { writeLibrary } from "../library/library-store.ts";
import type { LibraryWriter } from "../library/library-store.ts";
import { db } from "@repo/db/drizzle-client";
import { z } from "zod";

import { fetchPage } from "../fill/page-fetch.ts";
import type { PageFetch } from "../fill/page-fetch.ts";
import { fetchFeed, NOT_A_FEED_NOW } from "./feed-fetch.ts";
import { feedJobSchema, feedSource, keepCheck } from "./feed-store.ts";
import type { FeedCheck } from "./feed-store.ts";

const LIBRARY_FULL = "Your library is full, so new posts wait until there's room.";

type FeedJob = z.infer<typeof feedJobSchema>;

const feedWriter = (accountId: string) =>
  ({ accountId, actor: { kind: "import" } }) satisfies LibraryWriter;

const checkOf = async (fetch: PageFetch, source: string) => {
  const fetched = await fetchFeed(fetch, source);

  if (fetched.kind === "unreachable") {
    return { kind: "failed", sentence: fetched.sentence } satisfies FeedCheck;
  }

  return (
    fetched.feed === null
      ? { kind: "failed", sentence: NOT_A_FEED_NOW }
      : { kind: "listed", posts: fetched.feed.posts, title: fetched.feed.title }
  ) satisfies FeedCheck;
};

const answerSchema = z.object({ landed: z.number() });

export const feedRun = (fetch: PageFetch) =>
  ({
    payload: feedJobSchema,
    run: async ({ feedId }, { accountId }) => {
      const source = await feedSource(db, accountId, feedId);

      if (source === null) {
        return "done";
      }

      const keep = async (check: FeedCheck) =>
        await writeLibrary(
          feedWriter(accountId),
          { answer: answerSchema, opId: undefined },
          async (scope) => await keepCheck(scope, feedId, check),
        );

      const kept = await keep(await checkOf(fetch, source));

      if (!kept.ok && kept.refusal.kind === "quota") {
        await keep({ kind: "failed", sentence: LIBRARY_FULL });

        return "done";
      }

      return kept.ok ? "done" : "retry";
    },
    tries: { kind: "until-done" },
  }) satisfies JobRun<FeedJob>;

export const FEED_RUN = feedRun(fetchPage);
