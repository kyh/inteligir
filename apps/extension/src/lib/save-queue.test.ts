import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { json } from "node:stream/consumers";
import { after, before, beforeEach, describe, it } from "node:test";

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

type Answer = { readonly body: unknown; readonly status: number } | "none";

let waiting: Answer[] = [];
const sent: z.infer<typeof sentSchema>[] = [];

const server = createServer((request, response) => {
  void (async () => {
    const page = sentSchema.parse(await json(request));
    const known = request.url === "/api/save" && request.headers.authorization === "Bearer save_1";
    const answer = waiting.shift();
    sent.push(page);

    if (answer === "none") {
      request.socket.destroy();

      return;
    }

    response.writeHead(known ? (answer?.status ?? 404) : 404, {
      "content-type": "application/json",
    });
    response.end(JSON.stringify(answer?.body ?? {}));
  })();
});

const boundSchema = z.object({ port: z.number() });

const connect = async () => {
  const { port } = boundSchema.parse(server.address());
  await keepConnection({ key: "save_1", site: `http://127.0.0.1:${port}` });
};

const siteAnswering = (...answers: readonly Answer[]) => {
  waiting = [...answers];
};

const saved = { body: { created: true, path: "Bookmarks/Soil.md" }, status: 201 };
const asleep = { body: { error: "Still catching up." }, status: 503 };

const alarmIn = async () => {
  const alarm = await fakeBrowser.alarms.get(SEND_ALARM);

  return alarm === undefined ? null : alarm.scheduledTime - Date.now();
};

before(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
});

after(() => {
  server.close();
  server.closeAllConnections();
});

beforeEach(async () => {
  fakeBrowser.reset();
  sent.length = 0;
  await connect();
});

describe("a save", () => {
  it("sends the page as it was read, and is kept no longer", async () => {
    siteAnswering(saved);
    assert.deepStrictEqual(await save(PAGE), { created: true, kind: "saved" });
    assert.deepStrictEqual(sent, [{ html: PAGE.html, url: PAGE.url }]);
    assert.deepStrictEqual(await heldSaves(), []);
    assert.strictEqual(await alarmIn(), null);
  });

  for (const [when, answer, why] of [
    ["the site is catching up", asleep, "Still catching up."],
    ["there is no connection", "none", "Your site can't be reached."],
  ] as const) {
    it(`waits while ${when}, and goes when it can`, async () => {
      siteAnswering(answer, saved);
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
    siteAnswering({ body: "too large", status: 413 }, saved);
    assert.deepStrictEqual(await save(PAGE), { created: true, kind: "saved" });
    assert.deepStrictEqual(sent[1], { title: PAGE.title, url: PAGE.url });
  });

  it("the site won't take stays, and isn't sent again by itself", async () => {
    siteAnswering({ body: { error: "Not that." }, status: 400 });
    assert.deepStrictEqual(await save(PAGE), { kind: "refused", why: "Not that." });
    await sendHeld();
    assert.partialDeepStrictEqual(await heldSaves(), [{ problem: "Not that.", refused: true }]);
    assert.strictEqual(await alarmIn(), null);
  });

  it("is kept when the key no longer works", async () => {
    siteAnswering({ body: { error: "No." }, status: 401 });
    assert.deepStrictEqual(await save(PAGE), { kind: "not-connected" });
    const held = await heldSaves();
    assert.strictEqual(held.length, 1);
  });

  it("is kept until there is a site to send it to", async () => {
    await fakeBrowser.storage.local.clear();
    siteAnswering(saved);
    assert.deepStrictEqual(await save(PAGE), { kind: "not-connected" });
    await connect();
    await sendHeld();
    assert.strictEqual(sent.length, 1);
  });

  it("holds the ones behind it back while the site is off", async () => {
    siteAnswering(asleep, asleep, asleep);
    await save(PAGE);
    await save({ ...PAGE, url: "https://garden.example/worms" });
    await sendHeld();
    assert.strictEqual(sent.length, 3);
    const held = await heldSaves();
    assert.strictEqual(held.length, 2);
  });
});
