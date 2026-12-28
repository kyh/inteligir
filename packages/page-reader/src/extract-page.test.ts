import { readFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { extractPage } from "./extract-page.ts";

const CORPUS = path.join(import.meta.dirname, "test-support/corpus");
const PAGE_URL = "https://pages.example/posts/file";

const page = (name: string) => readFileSync(path.join(CORPUS, `${name}.html`), "utf-8");

const extracted = (name: string) => extractPage({ html: page(name), url: PAGE_URL });

describe("page meta", () => {
  it("reads the extractor's facts and the head's covers, the secure image first", () => {
    const { facts } = extracted("blog-post");
    assert.strictEqual(facts.title, "Keep your notes in files");
    assert.strictEqual(facts.site, "Field Notes");
    assert.strictEqual(facts.description, "A short argument for plain files over databases.");
    assert.deepStrictEqual(facts.images, [
      "https://cdn.fieldnotes.example/cover@2x.jpg",
      "https://pages.example/images/cover.jpg",
    ]);
    assert.strictEqual(facts.author, "Ada Lindqvist");
    assert.strictEqual(facts.published, "2024-03-04");
    assert.strictEqual(facts.lang, "en");
  });

  it("keeps the day an ISO time was written in, not UTC's", () => {
    const html = `<html><head><meta property="article:published_time" content="2024-03-05T20:30:00-08:00"></head><body></body></html>`;
    assert.strictEqual(extractPage({ html, url: PAGE_URL }).facts.published, "2024-03-05");
  });

  it("reads twitter tags and a JSON-LD @graph with several authors", () => {
    const { facts } = extracted("news-article");
    assert.strictEqual(facts.title, "Harbour bridge reopens after two years of repairs");
    assert.strictEqual(facts.site, "The Coastal Herald");
    assert.strictEqual(facts.author, "Maya Okafor, Tom Reyes");
    assert.strictEqual(facts.published, "2025-11-02");
    assert.deepStrictEqual(facts.images, [
      "https://img.coastalherald.example/bridge.png",
      "https://img.coastalherald.example/bridge-wide.jpg",
    ]);
  });

  it("falls back to the application name, the description meta and the bare <title>", () => {
    assert.partialDeepStrictEqual(extracted("docs-page").facts, {
      description: "How to configure the sync daemon's interval, paths and conflict policy.",
      site: "Tidepool Docs",
      title: "Configuring the sync daemon",
    });
    assert.partialDeepStrictEqual(extracted("bare-title").facts, {
      author: null,
      description: null,
      images: [],
      site: null,
      title: "A page with only a title",
    });
    assert.deepStrictEqual(extracted("bare-title").facts.images, []);
  });

  it("keeps the head's title and description when the extractor gives up on a page nested past it", () => {
    const html = `<html><head><title>A deep page</title><meta name="description" content="Words far down."></head><body>${"<div>".repeat(300)}<p>deep words</p>${"</div>".repeat(300)}</body></html>`;
    assert.partialDeepStrictEqual(extractPage({ html, url: PAGE_URL }).facts, {
      description: "Words far down.",
      title: "A deep page",
    });
  });

  it("takes no in-page anchor for a picture", () => {
    const html = `<html><head><meta property="og:image" content="#top"></head><body></body></html>`;
    assert.deepStrictEqual(extractPage({ html, url: PAGE_URL }).facts.images, []);
  });

  it("drops a script url among the images", () => {
    assert.deepStrictEqual(extracted("script-heavy").facts.images, [
      "https://cdn.app.example/v4.png",
    ]);
  });
});
