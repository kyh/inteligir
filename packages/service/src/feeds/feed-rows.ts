import { FEED_REFUSAL_TEXT, feedRowSchema } from "@repo/contract/library/feeds";
import type { FeedRefusal } from "@repo/contract/library/feeds";
import { FeedRefusedError } from "@repo/contract/rpc/v1-errors";
import { db } from "@repo/db/drizzle-client";
import { z } from "zod";

import { fetchPage } from "../fill/page-fetch.ts";
import type { PageFetch } from "../fill/page-fetch.ts";
import { answer, reading, writing } from "../library/library-access.ts";
import { writeLibrary } from "../library/library-store.ts";
import { resolveFeed } from "./feed-fetch.ts";
import {
  checkFeedNow,
  fileFeed,
  followedSchema,
  followFeed,
  listFeeds,
  unfollowFeed,
} from "./feed-store.ts";

const refused = (reason: FeedRefusal) =>
  new FeedRefusedError({ data: { reason }, message: FEED_REFUSAL_TEXT[reason] });

const removedSchema = z.object({ removed: z.boolean() });
const askedSchema = z.object({ asked: z.literal(true) });
const filedSchema = z.object({ feed: feedRowSchema });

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
  file: writing.feeds.file.handler(async ({ context, input }) =>
    answer(
      await writeLibrary(
        context.library,
        { answer: filedSchema, opId: input.opId },
        async (scope) => await fileFeed(scope, input.id, input.parentId),
      ),
    ),
  ),
  follow: writing.feeds.follow.handler(async ({ context, input }) => {
    const resolution = await resolveFeed(fetch, input.address);

    if (!resolution.ok) {
      throw refused(resolution.reason);
    }

    const followed = answer(
      await writeLibrary(
        context.library,
        { answer: followedSchema, opId: input.opId },
        async (scope) => await followFeed(scope, resolution.resolved, input.parentId ?? null),
      ),
    );

    if (followed.kind === "full") {
      throw refused("full");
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
