import { readFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { extractPage } from "./extract-page.ts";

const CORPUS = path.join(import.meta.dirname, "test-support/corpus");
const PAGE_URL = "https://pages.example/posts/file";

const page = (name: string) => readFileSync(path.join(CORPUS, `${name}.html`), "utf-8");

const factsOf = (html: string) => extractPage({ html, url: PAGE_URL }).facts;

describe("a page's facts", () => {
  it("are what it says of itself", () => {
    assert.deepStrictEqual(factsOf(page("blog-post")), {
      author: "Ada Lindqvist",
      description: "A short argument for plain files over databases.",
      published: "2024-03-04",
      title: "Keep your notes in files",
    });
  });

  it("are read from structured data, with several authors", () => {
    assert.partialDeepStrictEqual(factsOf(page("news-article")), {
      author: "Maya Okafor, Tom Reyes",
      published: "2025-11-02",
      title: "Harbour bridge reopens after two years of repairs",
    });
  });

  it("are left out where it says nothing", () => {
    assert.deepStrictEqual(factsOf(page("bare-title")), {
      author: null,
      description: null,
      published: null,
      title: "A page with only a title",
    });
  });

  it("keep the day a time was written in, not UTC's", () => {
    const { published } = factsOf(
      `<html><head><meta property="article:published_time" content="2024-03-05T20:30:00-08:00"></head><body></body></html>`,
    );

    assert.strictEqual(published, "2024-03-05");
  });

  it("come from the head when the page is nested too deep to extract", () => {
    const html = `<html><head><title>A deep page</title><meta name="description" content="Words far down."></head><body>${"<div>".repeat(300)}<p>deep words</p>${"</div>".repeat(300)}</body></html>`;
    assert.partialDeepStrictEqual(factsOf(html), {
      description: "Words far down.",
      title: "A deep page",
    });
  });
});
