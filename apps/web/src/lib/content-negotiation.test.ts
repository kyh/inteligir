import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { markdownResponse, prefersMarkdown } from "./content-negotiation.ts";

describe(prefersMarkdown.name, () => {
  for (const accept of [
    "text/markdown",
    "text/markdown, text/html;q=0.9",
    "text/html;q=0.5, text/markdown",
    "text/markdown, */*;q=0.1",
  ]) {
    it(`serves markdown for ${accept}`, () => {
      assert.strictEqual(prefersMarkdown(accept), true);
    });
  }

  for (const accept of [
    null,
    "",
    "*/*",
    "text/*",
    "text/html",
    "text/html, text/markdown",
    "text/markdown;q=0, */*",
    "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "application/json",
  ]) {
    it(`keeps the HTML page for ${accept}`, () => {
      assert.strictEqual(prefersMarkdown(accept), false);
    });
  }
});

describe(markdownResponse.name, () => {
  it("answers markdown that varies on Accept", async () => {
    const response = markdownResponse("# Hi");
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.headers.get("content-type"), "text/markdown; charset=utf-8");
    assert.match(response.headers.get("vary") ?? "", /Accept/u);
    assert.strictEqual(await response.text(), "# Hi");
  });

  it("keeps a caller's status and headers", () => {
    const response = markdownResponse("gone", {
      headers: { "Cache-Control": "no-store" },
      status: 404,
    });

    assert.strictEqual(response.status, 404);
    assert.strictEqual(response.headers.get("cache-control"), "no-store");
    assert.match(response.headers.get("vary") ?? "", /Accept/u);
  });
});
