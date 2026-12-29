import assert from "node:assert/strict";
import { describe, it } from "node:test";

import sharp from "sharp";

import { filePage, htmlPage, serveWeb } from "../test-support/web.test-utils.ts";
import { keepImages } from "./keep-images.ts";
import { pageFetch } from "./page-fetch.ts";

const picture = async (width: number, height: number, background: string) =>
  new Uint8Array(
    await sharp({ create: { background, channels: 3, height, width } })
      .png()
      .toBuffer(),
  );

const keeping = async (
  routes: Parameters<typeof serveWeb>[0],
  { deadlineMs }: { deadlineMs?: number } = {},
) => {
  const { asked, fetch } = serveWeb(routes);

  const kept = await keepImages(pageFetch({ deadlineMs: 20_000, fetch }), Object.keys(routes), {
    deadlineMs,
    retryAfterMs: [1, 1],
  });

  return { asked, kept };
};

describe("a page's images", () => {
  it("become WebP no larger than a note shows, whichever way they are taller", async () => {
    const { kept } = await keeping({
      "https://a.example/tall.png": filePage(await picture(500, 3200, "red"), "image/png"),
      "https://a.example/wide.png": filePage(await picture(3200, 800, "blue"), "image/png"),
    });

    const sizes = await Promise.all(
      [...kept].map(async ([url, { bytes, name }]) => {
        assert.match(name, /^[a-f0-9]{16}\.webp$/u);
        const { format, height, width } = await sharp(bytes).metadata();

        return [url, format, width, height];
      }),
    );

    assert.deepStrictEqual(
      new Set(sizes),
      new Set([
        ["https://a.example/tall.png", "webp", 250, 1600],
        ["https://a.example/wide.png", "webp", 1600, 400],
      ]),
    );
  });

  it("are one file when two addresses hold the same picture", async () => {
    const same = await picture(100, 100, "green");

    const { kept } = await keeping({
      "https://a.example/1.png": filePage(same, "image/png"),
      "https://a.example/2.png": filePage(same, "image/png"),
    });

    assert.strictEqual(kept.size, 2);
    assert.strictEqual(new Set([...kept.values()].map(({ name }) => name)).size, 1);
  });

  it("leave out icons, missing ones and what isn't a picture", async () => {
    const { kept } = await keeping({
      "https://a.example/gone.png": () => new Response("gone", { status: 410 }),
      "https://a.example/page.png": htmlPage("<p>Sign in</p>"),
      "https://a.example/tracker.png": filePage(await picture(1, 1, "white"), "image/png"),
    });

    assert.strictEqual(kept.size, 0);
  });

  it("are asked for again when the site says there were too many requests", async () => {
    const image = filePage(await picture(100, 100, "green"), "image/png");
    let asks = 0;

    const { kept } = await keeping({
      "https://a.example/1.png": () => {
        asks += 1;

        return asks < 3 ? new Response("slow down", { status: 429 }) : image();
      },
    });

    assert.strictEqual(kept.size, 1);
  });

  it("stop being fetched when the time is up", async () => {
    const { asked, kept } = await keeping(
      { "https://a.example/1.png": filePage(await picture(100, 100, "green"), "image/png") },
      { deadlineMs: 0 },
    );

    assert.strictEqual(kept.size, 0);
    assert.strictEqual(asked.length, 0);
  });
});
