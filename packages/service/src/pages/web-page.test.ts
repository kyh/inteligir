import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { savePageAskSchema } from "@repo/contract/rpc/vault-contract";
import sharp from "sharp";

import { filePage, htmlPage, serveWeb } from "../test-support/web.test-utils.ts";
import { pageFetch } from "./page-fetch.ts";
import { webPage } from "./web-page.ts";

const URL_OF_PAGE = "https://garden.example/soil";

const WORDS = "Soil is made of minerals, water, air and what once lived in it. ".repeat(12);

const pageOf = (heading: string) => `<html><head><title>${heading}</title>
<meta name="author" content="Ada Reed"><meta name="description" content="What soil is.">
<meta property="article:published_time" content="2026-03-04T10:00:00Z"></head>
<body><article><h1>${heading}</h1><p>${WORDS}</p><img src="/worm.png" alt="A worm"><p>${WORDS}</p></article></body></html>`;

const saving = async (
  ask: Parameters<typeof savePageAskSchema.parse>[0],
  routes: Parameters<typeof serveWeb>[0],
) => {
  const { asked, fetch } = serveWeb(routes);

  const page = await webPage(
    pageFetch({ deadlineMs: 20_000, fetch }),
    savePageAskSchema.parse(ask),
  );

  return { asked: asked.map(({ url }) => url), page };
};

const worm = async () =>
  filePage(
    new Uint8Array(
      await sharp({ create: { background: "pink", channels: 3, height: 90, width: 90 } })
        .png()
        .toBuffer(),
    ),
    "image/png",
  );

describe("a page as the vault keeps it", () => {
  it("is read from its link, with its facts and its images", async () => {
    const { page } = await saving(
      { tags: ["garden"], url: URL_OF_PAGE },
      { [URL_OF_PAGE]: htmlPage(pageOf("Soil")), "https://garden.example/worm.png": await worm() },
    );

    const [image] = page.images;
    assert.ok(image);
    assert.strictEqual(page.images.length, 1);
    assert.ok(page.article.includes(`![A worm](images/${image.name})`));

    assert.deepStrictEqual(
      { ...page, article: "", images: [] },
      {
        article: "",
        author: "Ada Reed",
        description: "What soil is.",
        images: [],
        published: "2026-03-04",
        tags: ["garden"],
        title: "Soil",
        url: URL_OF_PAGE,
      },
    );
  });

  it("is read from what the browser showed, without asking for the page", async () => {
    const { asked, page } = await saving(
      { html: pageOf("Members only"), title: "My name for it", url: URL_OF_PAGE },
      { "https://garden.example/worm.png": await worm() },
    );

    assert.deepStrictEqual(asked, ["https://garden.example/worm.png"]);
    assert.strictEqual(page.title, "My name for it");
    assert.ok(page.article.includes("Soil is made of minerals"));
    assert.ok(!("html" in page));
  });

  it("reads an image from the web when it can't be kept", async () => {
    const { page } = await saving({ html: pageOf("Soil"), url: URL_OF_PAGE }, {});

    assert.deepStrictEqual(page.images, []);
    assert.ok(page.article.includes("![A worm](https://garden.example/worm.png)"));
  });

  it("takes an article that was sent as it is", async () => {
    const { asked, page } = await saving({ article: "Mine.", url: URL_OF_PAGE }, {});

    assert.deepStrictEqual(asked, []);
    assert.strictEqual(page.article, "Mine.");
  });

  for (const [what, routes] of [
    ["refuses a stranger", { [URL_OF_PAGE]: htmlPage("no", 403) }],
    ["isn't a web page", { [URL_OF_PAGE]: filePage(new Uint8Array([1]), "application/zip") }],
  ] as const) {
    it(`is only its link when the site ${what}`, async () => {
      const { page } = await saving({ url: URL_OF_PAGE }, routes);

      assert.deepStrictEqual(page, {
        article: "",
        images: [],
        tags: [],
        title: "",
        url: URL_OF_PAGE,
      });
    });
  }
});
