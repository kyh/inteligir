import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FILL_LIMITS } from "@repo/contract/items/link-fill";

import { readHtml } from "./read-html.ts";
import { longPage } from "./test-support/long-page.test-utils.ts";

const MiB = 1024 * 1024;
const HEAP_CAP_MB = 96;

describe("a page at every limit", () => {
  it("reads within its heap budget", () => {
    const article = FILL_LIMITS.articleBytes * 2;
    const page = longPage(article, FILL_LIMITS.htmlBytes - article);
    assert.ok(page.html.length >= FILL_LIMITS.htmlBytes);
    let n = 0;

    const read = readHtml(
      { html: page.html, prefer: "article", url: "https://pages.example/long" },
      () => `b${String((n += 1))}`,
    );

    assert.ok(read.article.blocks.length > 500);
    assert.strictEqual(read.rung, "rich");
    assert.ok(process.memoryUsage().heapUsed < HEAP_CAP_MB * MiB);
  });
});
