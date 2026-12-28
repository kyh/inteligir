import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { fakeBrowser } from "wxt/testing/fake-browser";
import { z } from "zod";

import { keepConnection } from "./connection.ts";
import { heldSaves, save, SEND_ALARM, sendHeld } from "./save-queue.ts";

const PAGE = { html: "<p>Soil</p>", title: "Soil (3)", url: "https://garden.example/soil" };

const sentSchema = z.object({
  html: z.string().optional(),
  title: z.string().optional(),
  url: z.string(),
});

/** A site that gives these answers in turn, and what it was sent. */
const siteAnswering = (...answers: readonly (() => Response)[]) => {
  const sent: z.infer<typeof sentSchema>[] = [];
  const waiting = [...answers];

  mock.method(globalThis, "fetch", async (url: URL, init: RequestInit) => {
    await Promise.resolve();
    assert.strictEqual(url.href, "https://my.example/v1/vault/save");
    assert.strictEqual(new Headers(init.headers).get("authorization"), "Bearer save_1");
    sent.push(sentSchema.parse(JSON.parse(z.string().parse(init.body))));
    const answer = waiting.shift();
    assert.ok(answer, "the site was asked once too often");

    return answer();
  });

  return sent;
};

const saved = () => Response.json({ created: true, path: "Bookmarks/Soil.md" }, { status: 201 });
const asleep = () => Response.json({ error: "Still catching up." }, { status: 503 });

const offline = () => {
  throw new TypeError("Failed to fetch");
};

const alarmIn = async () => {
  const alarm = await fakeBrowser.alarms.get(SEND_ALARM);

  return alarm === undefined ? null : alarm.scheduledTime - Date.now();
};

beforeEach(async () => {
  fakeBrowser.reset();
  await keepConnection({ key: "save_1", site: "https://my.example" });
});

afterEach(() => {
  mock.restoreAll();
});

describe("a save", () => {
  it("sends the page as it was read, and is kept no longer", async () => {
    const sent = siteAnswering(saved);
    assert.deepStrictEqual(await save(PAGE), { created: true, kind: "saved" });
    assert.deepStrictEqual(sent, [{ html: PAGE.html, url: PAGE.url }]);
    assert.deepStrictEqual(await heldSaves(), []);
    assert.strictEqual(await alarmIn(), null);
  });

  for (const [when, answer, why] of [
    ["the site is catching up", asleep, "Still catching up."],
    ["there is no connection", offline, "Your site can't be reached."],
  ] as const) {
    it(`waits while ${when}, and goes when it can`, async () => {
      const sent = siteAnswering(answer, saved);
      assert.deepStrictEqual(await save(PAGE), { kind: "waiting", why });
      const wait = await alarmIn();
      assert.ok(wait !== null && wait > 50_000 && wait <= 60_000);

      await sendHeld();
      assert.strictEqual(sent.length, 2);
      assert.deepStrictEqual(await heldSaves(), []);
      assert.strictEqual(await alarmIn(), null);
    });
  }

  it("goes as its link when the page is too large to send", async () => {
    const sent = siteAnswering(() => new Response("too large", { status: 413 }), saved);
    assert.deepStrictEqual(await save(PAGE), { created: true, kind: "saved" });
    assert.deepStrictEqual(sent[1], { title: PAGE.title, url: PAGE.url });
  });

  it("the site won't take stays, and isn't sent again by itself", async () => {
    siteAnswering(() => Response.json({ error: "Not that." }, { status: 400 }));
    assert.deepStrictEqual(await save(PAGE), { kind: "refused", why: "Not that." });
    await sendHeld();
    assert.partialDeepStrictEqual(await heldSaves(), [{ problem: "Not that.", refused: true }]);
    assert.strictEqual(await alarmIn(), null);
  });

  it("is kept when the key no longer works", async () => {
    siteAnswering(() => Response.json({ error: "No." }, { status: 401 }));
    assert.deepStrictEqual(await save(PAGE), { kind: "not-connected" });
    const held = await heldSaves();
    assert.strictEqual(held.length, 1);
  });

  it("is kept until there is a site to send it to", async () => {
    await fakeBrowser.storage.local.clear();
    const sent = siteAnswering(saved);
    assert.deepStrictEqual(await save(PAGE), { kind: "not-connected" });
    await keepConnection({ key: "save_1", site: "https://my.example" });
    await sendHeld();
    assert.strictEqual(sent.length, 1);
  });

  it("holds the ones behind it back while the site is off", async () => {
    const sent = siteAnswering(asleep, asleep, asleep);
    await save(PAGE);
    await save({ ...PAGE, url: "https://garden.example/worms" });
    await sendHeld();
    assert.strictEqual(sent.length, 3);
    const held = await heldSaves();
    assert.strictEqual(held.length, 2);
  });
});
