import { FeedRefusedError } from "@repo/contract/rpc/v1-errors";
import { db } from "@repo/db/drizzle-client";
import { z } from "zod";

import { fetchPage } from "../fill/page-fetch.ts";
import type { PageFetch } from "../fill/page-fetch.ts";
import { answer, reading, writing } from "../library/library-access.ts";
import { writeLibrary } from "../library/library-store.ts";
import { resolveFeed } from "./feed-fetch.ts";
import { checkFeedNow, followedSchema, followFeed, listFeeds, unfollowFeed } from "./feed-store.ts";

const removedSchema = z.object({ removed: z.boolean() });
const askedSchema = z.object({ asked: z.literal(true) });

export const feedRows = (fetch: PageFetch) => ({
  check: writing.feeds.check.handler(async ({ context, input }) =>
    answer(
      await writeLibrary(
        context.library,
        { answer: askedSchema, opId: undefined },
        async (scope) => await checkFeedNow(scope, input.id),
      ),
    ),
  ),
  follow: writing.feeds.follow.handler(async ({ context, input }) => {
    const resolution = await resolveFeed(fetch, input.address);

    if (!resolution.ok) {
      throw new FeedRefusedError({ data: { reason: resolution.reason } });
    }

    const followed = answer(
      await writeLibrary(
        context.library,
        { answer: followedSchema, opId: input.opId },
        async (scope) => await followFeed(scope, resolution.resolved, input.parentId ?? null),
      ),
    );

    if (followed.kind === "full") {
      throw new FeedRefusedError({ data: { reason: "full" } });
    }

    return { created: followed.created, feed: followed.feed };
  }),
  list: reading.feeds.list.handler(
    async ({ context }) => await listFeeds(db, context.library.accountId),
  ),
  unfollow: writing.feeds.unfollow.handler(async ({ context, input }) =>
    answer(
      await writeLibrary(
        context.library,
        { answer: removedSchema, opId: input.opId },
        async (scope) => await unfollowFeed(scope, input.id),
      ),
    ),
  ),
});

export const FEED_ROWS = feedRows(fetchPage);
