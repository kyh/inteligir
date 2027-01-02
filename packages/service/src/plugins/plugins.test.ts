import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { getSiteDb, getVaultDb } from "@repo/db/drizzle-client";
import { bookmarkRun } from "@repo/db/drizzle-schema-site";
import { bookmark, connection, event } from "@repo/db/drizzle-schema-vault";
import { createRouterClient } from "@orpc/server";
import { eq } from "drizzle-orm";

import { env } from "../env.ts";
import { createORPCContext } from "../orpc.ts";
import { pageFetch } from "../pages/page-fetch.ts";
import { appRouter } from "../root-router.ts";
import { ORIGIN, signIn, personId } from "../test-support/auth-requests.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { RAINDROP_TOKEN, startFakeRaindrop } from "../test-support/fake-raindrop.test-utils.ts";
import { FAKE_X_APP, startFakeX } from "../test-support/fake-x.test-utils.ts";
import { serveWeb } from "../test-support/web.test-utils.ts";
import { createAccessKey, deleteAccessKey, listAccessKeys } from "../vault/access-keys.ts";
import { listNotes, readNote } from "../vault/notes.ts";
import { bringIn } from "./bring-in.ts";
import { handleBringIn, handleXCallback } from "./plugin-routes.ts";
import { receiveWebhook } from "./webhook/receive-webhook.ts";

const OFFLINE = pageFetch({ deadlineMs: 1000, fetch: serveWeb({}).fetch });

const siteOf = (cookie: string) =>
  createRouterClient(appRouter, {
    context: async () => await createORPCContext({ headers: new Headers({ cookie }) }),
  });

const post = (id: number) => ({ id: String(id), text: `Post number ${String(id)}` });

const postsDownTo = (from: number, to: number) =>
  Array.from({ length: from - to + 1 }, (_, index) => post(from - index));

const titlesFromX = async (owner: string) => {
  const rows = await getVaultDb(owner)
    .select({ source: event.source, title: event.title })
    .from(event)
    .orderBy(event.position);

  return rows.filter(({ source }) => source === "x").map(({ title }) => title);
};

const send = async (to: string, body: string) =>
  await receiveWebhook(new Request(ORIGIN, { body, method: "POST" }), to);

describe("plugins", () => {
  startFromEmptyDatabase();

  let x: Awaited<ReturnType<typeof startFakeX>>;
  let cookie = "";
  let owner = "";

  const site = () => siteOf(cookie);

  const notes = async () => {
    const { files } = await listNotes(owner, "Bookmarks", 1000);

    return files.map(({ path }) => path).toSorted();
  };

  const hold = async (until: Date | null) => {
    await getSiteDb()
      .insert(bookmarkRun)
      .values({ dueAt: new Date(), runningUntil: until, userId: owner })
      .onConflictDoUpdate({ set: { runningUntil: until }, target: bookmarkRun.userId });
  };

  const sync = async () => {
    await bringIn(owner, { asked: true, fetch: OFFLINE });
  };

  // WARNING: a sync the site starts by itself reads the web, so what starts one is wrapped in this.
  const withoutSync = async <T>(change: () => Promise<T>) => {
    await hold(new Date(Date.now() + 60_000));
    const changed = await change();
    await sync();
    await hold(null);

    return changed;
  };

  const letIn = async (app: typeof FAKE_X_APP | null) => {
    const { url } = await site().plugins.x.connect({ app });
    const { headers } = await fetch(url, { redirect: "manual" });
    const back = headers.get("location") ?? "";

    const response = await withoutSync(
      async () => await handleXCallback(new Request(back, { headers: { cookie } })),
    );

    await sync();

    return { back, response };
  };

  before(async () => {
    const { port } = new URL(env.X_STAND_IN ?? "");
    x = await startFakeX({ port: Number(port) });
    cookie = await signIn();
    owner = await personId();
  });

  after(async () => {
    await x.close();
  });

  it("are the owner's alone", async () => {
    const signedOut = { code: "UNAUTHORIZED", defined: true };
    await assert.rejects(siteOf("").plugins.overview(), signedOut);
    await assert.rejects(siteOf("").plugins.x.connect({ app: FAKE_X_APP }), signedOut);

    const response = await handleXCallback(new Request(`${ORIGIN}/?code=a&state=b`));
    assert.strictEqual(response.headers.get("location"), `${ORIGIN}/auth/login`);
  });

  it("say why X didn't let the site in, and keep the app to try again with", async () => {
    await assert.rejects(site().plugins.x.connect({ app: null }), { code: "NOT_FOUND" });

    await letIn({ ...FAKE_X_APP, clientId: "refused" });
    const refused = await site().plugins.overview();
    assert.strictEqual(refused.x?.account, null);
    assert.match(refused.x.problem ?? "", /didn't give this site access/u);

    await letIn({ ...FAKE_X_APP, clientSecret: "wrong secret" });
    const wrong = await site().plugins.overview();
    assert.match(wrong.x?.problem ?? "", /client ID and secret/u);

    const { url } = await site().plugins.x.connect({ app: null });
    assert.ok(url.includes("an-app"));
  });

  it("find every bookmark the first time, and save each as a note", async () => {
    x.setBookmarks(postsDownTo(130, 1));
    const { back } = await letIn(FAKE_X_APP);

    const {
      problem,
      waiting,
      x: account,
    } = {
      problem: null,
      ...(await site().plugins.overview()),
    };

    assert.strictEqual(problem, null);
    assert.strictEqual(waiting, 0);
    assert.partialDeepStrictEqual(account, { account: "@ada", problem: null });

    const saved = await notes();
    assert.strictEqual(saved.length, 130);

    const { text } = await readNote(owner, "Bookmarks/Post number 7.md", 0);
    assert.match(text, /url: https:\/\/x\.com\/i\/status\/7\n/u);
    assert.match(text, /\nPost number 7\n$/u);

    const again = await handleXCallback(new Request(back, { headers: { cookie } }));
    assert.strictEqual(again.status, 303);
    assert.partialDeepStrictEqual(await site().plugins.overview(), {
      x: { account: "@ada", problem: null },
    });
  });

  it("keep what opens the account encrypted", async () => {
    const [row] = await getVaultDb(owner).select().from(connection);
    assert.ok(row);
    assert.ok(!row.sealed.includes(FAKE_X_APP.clientSecret));
    assert.ok(!Buffer.from(row.sealed, "hex").toString().includes(FAKE_X_APP.clientId));
  });

  it("then ask X for a short page only, and stop at a post they know", async () => {
    x.setBookmarks(postsDownTo(133, 1));
    x.asked.length = 0;
    await sync();

    assert.strictEqual(x.asked.length, 1);
    assert.match(x.asked[0] ?? "", /^\/2\/users\/42\/bookmarks\?.*max_results=20/u);
    const saved = await notes();
    assert.strictEqual(saved.length, 133);
  });

  it("renew their sign-in when it runs out, and say so when they can't", async () => {
    x.failWith(402);
    await sync();
    const broke = await site().plugins.overview();
    assert.match(broke.x?.problem ?? "", /out of credits/u);
    assert.strictEqual(broke.x?.account, "@ada");

    x.failWith(null);
    x.forgetAccess();
    await sync();
    assert.partialDeepStrictEqual(await site().plugins.overview(), {
      x: { account: null, problem: "X no longer lets this site in." },
    });

    await letIn(null);
    assert.partialDeepStrictEqual(await site().plugins.overview(), {
      x: { account: "@ada", problem: null },
    });
  });

  it("run by a schedule only when they are due", async () => {
    await sync();
    x.asked.length = 0;
    const early = await handleBringIn();
    assert.strictEqual(early.status, 204);
    assert.strictEqual(x.asked.length, 0);

    await getSiteDb()
      .update(bookmarkRun)
      .set({ dueAt: new Date(0) });
    await handleBringIn();
    assert.strictEqual(x.asked.length, 1);

    await getSiteDb()
      .update(bookmarkRun)
      .set({
        dueAt: new Date(0),
        runningUntil: new Date(Date.now() + 60_000),
      });
    await bringIn(owner, { asked: true, fetch: OFFLINE });
    assert.strictEqual(x.asked.length, 1);
    await getSiteDb().update(bookmarkRun).set({ runningUntil: null });
  });

  it("take TikTok links once, and keep one as its link when TikTok never shows it", async () => {
    const links = [1, 2].map((index) => ({
      bookmarkedAt: `2026-01-0${String(index)}T10:00:00Z`,
      url: `https://www.tiktokv.com/share/video/700000000000000000${String(index)}/`,
    }));

    const bring = async () =>
      await withoutSync(async () => await site().plugins.tiktok.import({ links }));

    assert.deepStrictEqual(await bring(), { added: 2 });
    assert.deepStrictEqual(await bring(), { added: 0 });
    await sync();
    assert.partialDeepStrictEqual(await site().plugins.overview(), { waiting: 2 });

    await getVaultDb(owner).update(bookmark).set({ attempts: 3 });
    await getSiteDb()
      .update(bookmarkRun)
      .set({ dueAt: new Date(0) });
    await bringIn(owner, { asked: false, fetch: OFFLINE });
    assert.partialDeepStrictEqual(await site().plugins.overview(), { failed: 0, waiting: 0 });

    const saved = await notes();
    assert.ok(saved.includes("Bookmarks/www.tiktokv.com share video 7000000000000000001.md"));

    await assert.rejects(
      site().plugins.tiktok.import({
        links: [{ bookmarkedAt: null, url: "https://tiktok.com.evil.example/video/70000" }],
      }),
      { code: "BAD_REQUEST" },
    );
  });

  it("forget X and its bookmarks when it is disconnected, and leave the notes", async () => {
    await site().plugins.x.disconnect();
    assert.partialDeepStrictEqual(await site().plugins.overview(), { x: null });
    assert.strictEqual(await getVaultDb(owner).$count(bookmark), 2);
    const saved = await notes();
    assert.strictEqual(saved.length, 135);
  });

  it("bring in what Raindrop holds, with the person's own words and tags", async () => {
    const raindrop = await startFakeRaindrop({
      port: Number(new URL(env.RAINDROP_STAND_IN ?? "").port),
    });

    try {
      await assert.rejects(site().plugins.raindrop.connect({ token: "wrong" }), {
        code: "UNPROCESSABLE_CONTENT",
        message: /doesn't take this token/u,
      });

      assert.partialDeepStrictEqual(await site().plugins.overview(), { raindrop: null });

      raindrop.setItems([
        { id: 2, link: "https://b.example/two", note: "", tags: [], title: "Two" },
        { id: 1, link: "https://a.example/one", note: "Cook *this*", tags: ["food"], title: "One" },
      ]);

      await withoutSync(
        async () => await site().plugins.raindrop.connect({ token: RAINDROP_TOKEN }),
      );

      await sync();

      assert.partialDeepStrictEqual(await site().plugins.overview(), {
        raindrop: { account: "Ada Lovelace", problem: null },
        waiting: 0,
      });

      const { text } = await readNote(owner, "Bookmarks/One.md", 0);
      assert.match(text, /food/u);
      assert.match(text, /Cook \\\*this\\\*/u);

      const more = ["Three", "Four"].map((title, index) => ({
        id: index + 3,
        link: `https://a.example/${title}`,
        note: "",
        tags: [],
        title,
      }));

      raindrop.setItems(more.slice(0, 1));

      await bringIn(owner, {
        asked: true,
        fetch: async (request) => {
          raindrop.setItems(more.toReversed());
          await sync();

          return await OFFLINE(request);
        },
      });

      const saved = await notes();
      assert.ok(saved.includes("Bookmarks/Four.md"), "what was asked for during a run follows it");

      raindrop.refuse();
      await sync();

      assert.partialDeepStrictEqual(await site().plugins.overview(), {
        raindrop: { account: null },
      });
    } finally {
      await raindrop.close();
    }
  });

  it("log what came in once its source was connected, and what was there before as nothing new", async () => {
    const logged = await titlesFromX(owner);
    assert.strictEqual(logged.length, 133);
    assert.deepStrictEqual(logged.slice(-3).toSorted(), [
      "Post number 131",
      "Post number 132",
      "Post number 133",
    ]);
  });

  it("keep what a webhook is sent, until its address is deleted", async () => {
    const key = await createAccessKey(owner, "hook", "Shop");

    const sent = await send(key, JSON.stringify({ title: "A new order", total: 3 }));
    assert.strictEqual(sent.status, 202);
    const plain = await send(key, "just words");
    assert.strictEqual(plain.status, 202);
    const large = await send(key, "x".repeat(100_001));
    assert.strictEqual(large.status, 413);
    const save = await send(await createAccessKey(owner, "save", "Phone"), "x");
    assert.strictEqual(save.status, 404);

    const rows = await getVaultDb(owner)
      .select({ body: event.body, title: event.title })
      .from(event)
      .where(eq(event.source, "webhook"))
      .orderBy(event.position);

    assert.deepStrictEqual(rows, [
      { body: JSON.stringify({ title: "A new order", total: 3 }), title: "A new order" },
      { body: "just words", title: "Shop" },
    ]);

    const monthOld = new Date(Date.now() - 31 * 86_400_000);
    const bulky = { body: "x".repeat(10_000_000), source: "webhook", title: "Large" } as const;

    await getVaultDb(owner)
      .insert(event)
      .values([
        { happenedAt: monthOld, source: "webhook", title: "Old" },
        { ...bulky, happenedAt: new Date(Date.now() - 1000) },
      ]);

    const full = await send(key, "{}");
    assert.strictEqual(full.status, 429);

    await getVaultDb(owner).delete(event).where(eq(event.title, "Large"));
    await send(key, "{}");
    assert.strictEqual(await getVaultDb(owner).$count(event, eq(event.title, "Old")), 0);

    const keys = await listAccessKeys(owner);
    await deleteAccessKey(owner, keys.find(({ kind }) => kind === "hook")?.id ?? "");
    const gone = await send(key, "{}");
    assert.strictEqual(gone.status, 404);
  });
});
