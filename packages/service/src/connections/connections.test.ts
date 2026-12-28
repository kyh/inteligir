import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";

import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { db } from "@repo/db/drizzle-client";
import { bookmark, bookmarkRun, connection } from "@repo/db/drizzle-schema";
import { createRouterClient } from "@orpc/server";

import { env } from "../env.ts";
import { createORPCContext } from "../orpc.ts";
import { pageFetch } from "../pages/page-fetch.ts";
import { appRouter } from "../root-router.ts";
import { ORIGIN, ownerCookie } from "../test-support/auth-requests.test-utils.ts";
import { dbSuiteSkip, startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { FAKE_X_APP, startFakeX } from "../test-support/fake-x.test-utils.ts";
import { serveWeb } from "../test-support/web.test-utils.ts";
import { stopLocalVault } from "../vault/vault.ts";
import { handleSyncBookmarks, handleXCallback } from "./connection-routes.ts";
import { syncBookmarks } from "./sync-bookmarks.ts";

const PATIENT = { interval: 50, timeout: 20_000 };

const OFFLINE = pageFetch({ deadlineMs: 1000, fetch: serveWeb({}).fetch });

const siteOf = (cookie: string) =>
  createRouterClient(appRouter, {
    context: async () => await createORPCContext({ headers: new Headers({ cookie }) }),
  });

const post = (id: number) => ({ id: String(id), text: `Post number ${String(id)}` });

const postsDownTo = (from: number, to: number) =>
  Array.from({ length: from - to + 1 }, (_, index) => post(from - index));

const notes = async () => {
  try {
    const names = await readdir(path.join(env.VAULT_DIR, "data/vault/Bookmarks"));

    return names.filter((name) => name.endsWith(".md")).toSorted();
  } catch {
    return [];
  }
};

describe("connections", { skip: dbSuiteSkip }, () => {
  startFromEmptyDatabase();

  let x: Awaited<ReturnType<typeof startFakeX>>;
  let cookie = "";

  const site = () => siteOf(cookie);

  const idle = async () => {
    await waitFor(async () => {
      const { running } = await site().connections.overview();
      assert.strictEqual(running, false);
    }, PATIENT);
  };

  const letIn = async (app: typeof FAKE_X_APP | null) => {
    const { url } = await site().connections.x.connect({ app });
    const { headers } = await fetch(url, { redirect: "manual" });
    const back = headers.get("location") ?? "";
    const response = await handleXCallback(new Request(back, { headers: { cookie } }));
    await idle();

    return { back, response };
  };

  const sync = async () => {
    await idle();
    await syncBookmarks({ asked: true, fetch: OFFLINE });
  };

  // WARNING: a sync the site starts by itself reads the web, so what starts one is wrapped in this.
  const withoutSync = async <T>(change: () => Promise<T>) => {
    await idle();
    await db.update(bookmarkRun).set({ runningUntil: new Date(Date.now() + 60_000) });
    const changed = await change();
    await syncBookmarks({ asked: true, fetch: OFFLINE });
    await db.update(bookmarkRun).set({ runningUntil: null });

    return changed;
  };

  before(async () => {
    const { port } = new URL(env.X_STAND_IN ?? "");
    x = await startFakeX({ port: Number(port) });
    cookie = await ownerCookie();
    const { vault } = site();
    await vault.obsidian.signIn({ code: "", email: "me@example.com", password: "right password" });
    const { vaults } = await vault.obsidian.listVaults();
    await vault.obsidian.chooseVault({ encryptionPassword: "", vaultId: vaults[0]?.id ?? "" });
    await waitFor(async () => {
      assert.partialDeepStrictEqual(await vault.status(), { sync: { kind: "synced" } });
    }, PATIENT);
  });

  after(async () => {
    await stopLocalVault();
    await x.close();
  });

  it("are the owner's alone", async () => {
    const signedOut = { code: "UNAUTHORIZED", defined: true };
    await assert.rejects(siteOf("").connections.overview(), signedOut);
    await assert.rejects(siteOf("").connections.x.connect({ app: FAKE_X_APP }), signedOut);

    const response = await handleXCallback(new Request(`${ORIGIN}/?code=a&state=b`));
    assert.strictEqual(response.headers.get("location"), `${ORIGIN}/auth/login`);
  });

  it("say why X didn't let the site in, and keep the app to try again with", async () => {
    await assert.rejects(site().connections.x.connect({ app: null }), { code: "NOT_FOUND" });

    await letIn({ ...FAKE_X_APP, clientId: "refused" });
    const refused = await site().connections.overview();
    assert.strictEqual(refused.x?.account, null);
    assert.match(refused.x.problem ?? "", /didn't give this site access/u);

    await letIn({ ...FAKE_X_APP, clientSecret: "wrong secret" });
    const wrong = await site().connections.overview();
    assert.match(wrong.x?.problem ?? "", /client ID and secret/u);

    const { url } = await site().connections.x.connect({ app: null });
    assert.ok(url.includes("an-app"));
  });

  it("find every bookmark the first time, and leave a read-only vault asleep", async () => {
    x.setBookmarks(postsDownTo(130, 1));
    const { back } = await letIn(FAKE_X_APP);

    const {
      problem,
      waiting,
      x: account,
    } = {
      problem: null,
      ...(await site().connections.overview()),
    };

    assert.strictEqual(problem, null);
    assert.strictEqual(waiting, 130);
    assert.partialDeepStrictEqual(account, { account: "@ada", problem: null });
    assert.deepStrictEqual(await notes(), []);

    const [run] = await db.select().from(bookmarkRun);
    assert.ok(run && run.dueAt.getTime() > Date.now() + 23 * 60 * 60 * 1000);

    const again = await handleXCallback(new Request(back, { headers: { cookie } }));
    assert.strictEqual(again.status, 303);
    assert.partialDeepStrictEqual(await site().connections.overview(), {
      x: { account: "@ada", problem: null },
    });
  });

  it("keep what opens the account encrypted", async () => {
    const [row] = await db.select().from(connection);
    assert.ok(row);
    assert.ok(!row.sealed.includes(FAKE_X_APP.clientSecret));
    assert.ok(!Buffer.from(row.sealed, "hex").toString().includes(FAKE_X_APP.clientId));
  });

  it("save what was waiting once the vault takes notes", async () => {
    await withoutSync(async () => await site().vault.sync.setMode({ mode: "two-way" }));
    await waitFor(async () => {
      assert.partialDeepStrictEqual(await site().vault.status(), { sync: { kind: "synced" } });
    }, PATIENT);

    await sync();
    assert.partialDeepStrictEqual(await site().connections.overview(), { failed: 0, waiting: 0 });

    const saved = await notes();
    assert.strictEqual(saved.length, 130);

    const note = await readFile(
      path.join(env.VAULT_DIR, "data/vault/Bookmarks/Post number 7.md"),
      "utf-8",
    );

    assert.match(note, /url: https:\/\/x\.com\/i\/status\/7\n/u);
    assert.match(note, /\nPost number 7\n$/u);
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
    const broke = await site().connections.overview();
    assert.match(broke.x?.problem ?? "", /out of credits/u);
    assert.strictEqual(broke.x?.account, "@ada");

    x.failWith(null);
    x.forgetAccess();
    await sync();
    assert.partialDeepStrictEqual(await site().connections.overview(), {
      x: { account: null, problem: "X no longer lets this site in." },
    });

    await letIn(null);
    assert.partialDeepStrictEqual(await site().connections.overview(), {
      x: { account: "@ada", problem: null },
    });
  });

  it("run by a schedule only when they are due", async () => {
    await sync();
    x.asked.length = 0;
    const early = await handleSyncBookmarks();
    assert.strictEqual(early.status, 204);
    assert.strictEqual(x.asked.length, 0);

    await db.update(bookmarkRun).set({ dueAt: new Date(0) });
    await handleSyncBookmarks();
    assert.strictEqual(x.asked.length, 1);

    await db.update(bookmarkRun).set({
      dueAt: new Date(0),
      runningUntil: new Date(Date.now() + 60_000),
    });
    await syncBookmarks({ asked: true, fetch: OFFLINE });
    assert.strictEqual(x.asked.length, 1);
    await db.update(bookmarkRun).set({ runningUntil: null });
  });

  it("take TikTok links once, and keep one as its link when TikTok never shows it", async () => {
    const links = [1, 2].map((index) => ({
      bookmarkedAt: `2026-01-0${String(index)}T10:00:00Z`,
      url: `https://www.tiktokv.com/share/video/700000000000000000${String(index)}/`,
    }));

    const bring = async () =>
      await withoutSync(async () => await site().connections.tiktok.import({ links }));

    assert.deepStrictEqual(await bring(), { added: 2 });
    assert.deepStrictEqual(await bring(), { added: 0 });
    await sync();
    assert.partialDeepStrictEqual(await site().connections.overview(), { waiting: 2 });

    await db.update(bookmark).set({ attempts: 3 });
    await db.update(bookmarkRun).set({ dueAt: new Date(0) });
    await syncBookmarks({ asked: false, fetch: OFFLINE });
    assert.partialDeepStrictEqual(await site().connections.overview(), { failed: 0, waiting: 0 });

    const saved = await notes();
    assert.ok(saved.includes("www.tiktokv.com share video 7000000000000000001.md"));

    await assert.rejects(
      site().connections.tiktok.import({
        links: [{ bookmarkedAt: null, url: "https://tiktok.com.evil.example/video/70000" }],
      }),
      { code: "BAD_REQUEST" },
    );
  });

  it("forget X and its bookmarks when it is disconnected, and leave the notes", async () => {
    await site().connections.x.disconnect();
    assert.partialDeepStrictEqual(await site().connections.overview(), { x: null });
    assert.strictEqual(await db.$count(bookmark), 2);
    const saved = await notes();
    assert.strictEqual(saved.length, 135);
  });
});
