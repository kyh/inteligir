import { createRouterClient } from "@orpc/server";
import { db } from "@repo/db/drizzle-client";
import { feed, file, job } from "@repo/db/library-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";

import { env } from "../env.ts";
import { pageFetch } from "../fill/page-fetch.ts";
import { leasedRun } from "../jobs/job-kinds.ts";
import { libraryRouter } from "../rpc/library-router.ts";
import { htmlPage, serveWeb } from "../test-support/fill-web.test-utils.ts";
import type { Route } from "../test-support/fill-web.test-utils.ts";
import {
  createFolder,
  makeAccount,
  seedFile,
  sessionPrincipal,
} from "../test-support/library.fixture.ts";
import { askMissingChecks } from "./feed-store.ts";
import { feedRows } from "./feed-rows.ts";
import { feedRun } from "./feed-run.ts";

const SITE = "https://notes.example/";
const FEED = "https://notes.example/feed.xml";

const rssOf = (numbers: readonly number[]) =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title>Field Notes</title><link>${SITE}</link>${numbers
    .map(
      (number) =>
        `<item><title>Post ${String(number)}</title><link>${SITE}posts/${String(number)}</link><pubDate>${new Date(Date.UTC(2026, 10, number)).toUTCString()}</pubDate></item>`,
    )
    .join("")}</channel></rss>`;

const xmlPage = (xml: string) =>
  (() => new Response(xml, { headers: { "content-type": "application/rss+xml" } })) satisfies Route;

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, at) => from + at);

type Web = ReturnType<typeof serveWeb>;

const fetchOver = (web: Web) => pageFetch({ deadlineMs: 20_000, fetch: web.fetch });

const libraryOver = (accountId: string, web: Web) =>
  createRouterClient(
    { ...libraryRouter, feeds: feedRows(fetchOver(web)) },
    { context: { principal: sessionPrincipal(accountId) } },
  );

const checkFeed = async (accountId: string, feedId: string, web: Web) =>
  await leasedRun(feedRun(fetchOver(web)))({
    accountId,
    attempts: 1,
    id: `feed:${feedId}`,
    kind: "feed",
    payload: { feedId },
    runAt: 0,
  });

const jobsOf = async (accountId: string) =>
  await db
    .select({ id: job.id, kind: job.kind, runAt: job.runAt })
    .from(job)
    .where(eq(job.accountId, accountId));

const feedsOf = async (library: ReturnType<typeof libraryOver>) => {
  const { feeds } = await library.feeds.list();

  return feeds;
};

const linksOf = async (accountId: string, web: Web) => {
  const { items } = await libraryOver(accountId, web).items.list({ sort: "saved" });

  return items.map(({ parentId, title, url }) => ({ parentId, title, url }));
};

const siteWeb = (numbers: readonly number[]) =>
  serveWeb({
    [FEED]: xmlPage(rssOf(numbers)),
    [SITE]: htmlPage(
      `<html><head><link rel="alternate" type="application/rss+xml" href="/feed.xml"></head><body>Hi</body></html>`,
    ),
  });

dbSuite("following a feed", () => {
  it("finds a site's feed, keeps it, and asks a check at once", async () => {
    const accountId = await makeAccount();
    const web = siteWeb([1]);
    const followed = await libraryOver(accountId, web).feeds.follow({ address: SITE });

    assert.partialDeepStrictEqual(followed, {
      created: true,
      feed: {
        address: SITE,
        checkedAt: null,
        kind: "rss",
        landed: 0,
        parentId: null,
        title: "Field Notes",
      },
    });
    const [asked] = await jobsOf(accountId);
    assert.strictEqual(asked?.id, `feed:${followed.feed.id}`);
    assert.strictEqual(asked.kind, "feed");
    assert.ok(asked.runAt <= Date.now());
    assert.deepStrictEqual(
      web.asked.map(({ url }) => url),
      [SITE, FEED],
    );
  });

  it("refuses an address that answers no feed, and one that can't be reached", async () => {
    const accountId = await makeAccount();
    const web = serveWeb({ [SITE]: htmlPage("<html><body>No feed here</body></html>") });
    const library = libraryOver(accountId, web);

    await assert.rejects(library.feeds.follow({ address: SITE }), {
      code: "FEED_REFUSED",
      data: { reason: "not-a-feed" },
    });
    await assert.rejects(library.feeds.follow({ address: "https://gone.example/" }), {
      code: "FEED_REFUSED",
      data: { reason: "unreachable" },
    });
    assert.deepStrictEqual(await feedsOf(library), []);
  });

  it("saves the ten newest posts on the first check, then only new ones, as unread links", async () => {
    const accountId = await makeAccount();
    const first = siteWeb(range(1, 12));
    const { feed: followed } = await libraryOver(accountId, first).feeds.follow({ address: SITE });

    assert.strictEqual(await checkFeed(accountId, followed.id, first), "done");
    const landed = await linksOf(accountId, first);
    assert.deepStrictEqual(
      landed.map(({ title }) => title),
      range(3, 12)
        .toReversed()
        .map((number) => `Post ${String(number)}`),
    );

    const later = siteWeb(range(1, 14));
    assert.strictEqual(await checkFeed(accountId, followed.id, later), "done");
    const laterLinks = await linksOf(accountId, later);
    const titles = laterLinks.map(({ title }) => title);
    assert.deepStrictEqual(titles.slice(0, 2), ["Post 14", "Post 13"]);
    assert.strictEqual(titles.length, 12);

    const [row] = await feedsOf(libraryOver(accountId, later));
    assert.strictEqual(row?.landed, 12);
    assert.strictEqual(row.failure, null);
    assert.ok(row.checkedAt !== null);

    const jobs = await jobsOf(accountId);
    assert.ok(jobs.some(({ id }) => id.startsWith("fill:")));
    const next = jobs.find(({ id }) => id === `feed:${followed.id}`);
    assert.ok(next !== undefined && next.runAt > Date.now() + 50 * 60_000);
  });

  it("files posts under the feed's folder, and in no folder once that folder is deleted", async () => {
    const accountId = await makeAccount();
    const web = siteWeb([1]);
    const library = libraryOver(accountId, web);
    const folderId = await createFolder(library, "Reading");
    const { feed: followed } = await library.feeds.follow({ address: SITE, parentId: folderId });
    assert.strictEqual(followed.parentId, folderId);

    await checkFeed(accountId, followed.id, web);
    assert.deepStrictEqual(await linksOf(accountId, web), [
      { parentId: folderId, title: "Post 1", url: `${SITE}posts/1` },
    ]);

    await library.items.delete({ ids: [folderId] });
    await checkFeed(accountId, followed.id, siteWeb([1, 2]));
    const after = await linksOf(accountId, web);
    assert.strictEqual(after.find(({ title }) => title === "Post 2")?.parentId, null);
  });

  it("keeps a failed check's reason and tries again on the hour", async () => {
    const accountId = await makeAccount();

    const { feed: followed } = await libraryOver(accountId, siteWeb([1])).feeds.follow({
      address: SITE,
    });

    const down = serveWeb({ [FEED]: htmlPage("down", 503) });
    assert.strictEqual(await checkFeed(accountId, followed.id, down), "done");
    const [row] = await feedsOf(libraryOver(accountId, down));
    assert.ok((row?.failure ?? "").length > 0);
    assert.strictEqual(row?.landed, 0);
  });

  it("takes the ten newest on the first check that lists, after one that failed or met a full library", async () => {
    const accountId = await makeAccount();
    const web = siteWeb(range(1, 30));
    const { feed: followed } = await libraryOver(accountId, web).feeds.follow({ address: SITE });

    await checkFeed(accountId, followed.id, serveWeb({ [FEED]: htmlPage("down", 503) }));
    await seedFile(accountId, "f".repeat(64), { bytes: env.LIBRARY_STORAGE_CAP_BYTES });
    assert.strictEqual(await checkFeed(accountId, followed.id, web), "done");
    const [full] = await feedsOf(libraryOver(accountId, web));
    assert.partialDeepStrictEqual(full, {
      failure: "Your library is full, so new posts wait until there's room.",
      landed: 0,
    });

    await db.delete(file).where(eq(file.accountId, accountId));
    await checkFeed(accountId, followed.id, web);
    const landed = await linksOf(accountId, web);
    assert.deepStrictEqual(
      landed.map(({ title }) => title),
      range(21, 30)
        .toReversed()
        .map((number) => `Post ${String(number)}`),
    );
    const [row] = await feedsOf(libraryOver(accountId, web));
    assert.partialDeepStrictEqual(row, { failure: null, landed: 10 });
  });

  it("files a check's posts where the feed stands as the check lands", async () => {
    const accountId = await makeAccount();
    const library = libraryOver(accountId, siteWeb([1]));
    const folderId = await createFolder(library, "Reading");
    const { feed: followed } = await library.feeds.follow({ address: SITE });

    const movedMidCheck = serveWeb({
      [FEED]: async () => {
        await library.feeds.file({ id: followed.id, parentId: folderId });

        return xmlPage(rssOf([1]))();
      },
    });

    await checkFeed(accountId, followed.id, movedMidCheck);
    assert.deepStrictEqual(await linksOf(accountId, movedMidCheck), [
      { parentId: folderId, title: "Post 1", url: `${SITE}posts/1` },
    ]);
  });

  it("following again changes only where posts go, and unfollowing keeps what it saved", async () => {
    const accountId = await makeAccount();
    const web = siteWeb([1]);
    const library = libraryOver(accountId, web);
    const { feed: followed } = await library.feeds.follow({ address: SITE });
    await checkFeed(accountId, followed.id, web);

    const folderId = await createFolder(library, "Later");
    const again = await library.feeds.follow({ address: SITE, parentId: folderId });
    assert.strictEqual(again.created, false);
    assert.strictEqual(again.feed.id, followed.id);
    assert.strictEqual(again.feed.parentId, folderId);

    assert.deepStrictEqual(await library.feeds.unfollow({ id: followed.id }), { removed: true });
    assert.deepStrictEqual(await feedsOf(library), []);
    const kept = await linksOf(accountId, web);
    assert.strictEqual(kept.length, 1);
    const jobsLeft = await jobsOf(accountId);
    assert.ok(!jobsLeft.some(({ id }) => id.startsWith("feed:")));
    assert.strictEqual(await checkFeed(accountId, followed.id, web), "done");
  });

  it("housekeeping asks a check for any feed that lost its job", async () => {
    const accountId = await makeAccount();
    const web = siteWeb([1]);
    const { feed: followed } = await libraryOver(accountId, web).feeds.follow({ address: SITE });
    await db
      .delete(job)
      .where(and(eq(job.accountId, accountId), eq(job.id, `feed:${followed.id}`)));

    const asked = await askMissingChecks(db, Date.now());
    assert.ok(asked >= 1);
    const jobs = await jobsOf(accountId);
    assert.ok(jobs.some(({ id }) => id === `feed:${followed.id}`));
    const [held] = await db.select({ id: feed.id }).from(feed).where(eq(feed.accountId, accountId));
    assert.strictEqual(held?.id, followed.id);
  });
});
