import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  coverPicture,
  deviceKeepsReading,
  fillKeepsReading,
  FILL_LIMITS,
  isPage,
  preferredText,
} from "./link-fill.ts";
import { heifOf, pngOf } from "../test-support/picture-heads.test-utils.ts";

describe("a cover candidate", () => {
  it("is a cover when its bytes are a picture of a cover's size, by the type they are", () => {
    assert.deepStrictEqual(coverPicture(pngOf(1200, 630)), { mime: "image/png" });
    assert.strictEqual(coverPicture(pngOf(FILL_LIMITS.coverMinEdge - 1, 64)), null);
    assert.strictEqual(coverPicture(new TextEncoder().encode("<html>not a picture</html>")), null);
  });

  it("is no cover when its header names more pixels than a device may decode, however small the file", () => {
    const edge = Math.floor(Math.sqrt(FILL_LIMITS.coverMaxPixels));
    assert.deepStrictEqual(coverPicture(pngOf(edge, edge)), { mime: "image/png" });
    assert.strictEqual(coverPicture(pngOf(edge + 1, edge + 1)), null);
    assert.strictEqual(coverPicture(pngOf(30_000, 30_000)), null);
  });

  it("holds an AVIF and a HEIC to a cover's size as it holds any picture", () => {
    assert.deepStrictEqual(coverPicture(heifOf("avif", [[1200, 630]])), { mime: "image/avif" });
    assert.strictEqual(coverPicture(heifOf("avif", [[1, 1]])), null, "a tracking pixel");
    assert.strictEqual(coverPicture(heifOf("heic", [[30_000, 30_000]])), null);
  });
});

describe("an answer", () => {
  const html = new TextEncoder().encode("<!doctype html><p>a page</p>");
  const pdf = new TextEncoder().encode("%PDF-1.7\n");

  it("is a page by the type it declared, and none reads as one", () => {
    assert.strictEqual(isPage({ bytes: html, mediaType: "text/html" }), true);
    assert.strictEqual(isPage({ bytes: html, mediaType: "application/xhtml+xml" }), true);
    assert.strictEqual(isPage({ bytes: html, mediaType: null }), true);
    assert.strictEqual(isPage({ bytes: html, mediaType: "application/json" }), false);
  });

  it("is a file when its first bytes say so, whatever it was served as", () => {
    assert.strictEqual(isPage({ bytes: pdf, mediaType: null }), false);
    assert.strictEqual(isPage({ bytes: pdf, mediaType: "text/html" }), false);
    assert.strictEqual(isPage({ bytes: pngOf(1200, 630), mediaType: "text/html" }), false);
  });
});

describe("a page's text", () => {
  it("is its description at a video's or a song's address, and its article at any other", () => {
    assert.strictEqual(preferredText("https://www.youtube.com/watch?v=abc123"), "description");
    assert.strictEqual(preferredText("https://open.spotify.com/track/abc123"), "description");
    assert.strictEqual(preferredText("https://stephango.com/file-over-app"), "article");
  });

  it("goes by the address the item's kind does when a link's redirects end elsewhere", () => {
    const short = "https://bit.ly/x";
    assert.strictEqual(preferredText(short, "https://vimeo.com/123456"), "description");
    assert.strictEqual(preferredText(short, "https://stephango.com/file-over-app"), "article");
    assert.strictEqual(
      preferredText(
        "https://open.spotify.com/track/abc123",
        "https://open.spotify.com/intl-de/track/abc123",
      ),
      "description",
    );
  });
});

describe("a reading", () => {
  const facts = { description: null, title: null };

  it("with an article is kept by every reader", () => {
    assert.strictEqual(deviceKeepsReading({ rung: "rich" }), true);
    assert.strictEqual(fillKeepsReading({ facts, rung: "rich" }), true);
  });

  it("of a page that only named itself goes from a device to the fill, which keeps it", () => {
    assert.strictEqual(deviceKeepsReading({ rung: null }), false);
    assert.strictEqual(
      fillKeepsReading({ facts: { ...facts, title: "A shell" }, rung: null }),
      true,
    );
    assert.strictEqual(
      fillKeepsReading({ facts: { ...facts, description: "A shell" }, rung: null }),
      true,
    );
  });

  it("of a page that settled no text and named itself nowhere is kept by nothing", () => {
    assert.strictEqual(fillKeepsReading({ facts, rung: null }), false);
  });
});
