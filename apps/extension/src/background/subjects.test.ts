import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pageSubject, pictureSubject, shotSubject } from "./subjects.ts";

const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
]);

const TAB = { id: 7, title: "File over app", url: "https://example.test/essays/file-over-app" };

describe("what a save names", () => {
  it("names a screenshot after its page, by title or else by site, and tells how it was shot", () => {
    assert.partialDeepStrictEqual(shotSubject(PNG, TAB, "area"), {
      kind: "picture",
      name: "Screenshot of File over app.png",
      source: "area",
      tabId: 7,
      title: "Screenshot of File over app",
    });
    assert.partialDeepStrictEqual(shotSubject(PNG, { ...TAB, title: "  " }, "visible"), {
      title: "Screenshot of example.test",
    });
  });

  it("carries a picture's bytes as a data address, named after its own address", () => {
    const picture = pictureSubject(PNG, TAB, "https://cdn.example.test/photos/harbour.png");
    assert.partialDeepStrictEqual(picture, {
      kind: "picture",
      name: "harbour.png",
      source: "image",
      title: "",
    });
    assert.strictEqual(picture?.dataUrl, "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==");
  });

  it("is nothing for bytes that are no picture", () => {
    assert.strictEqual(pictureSubject(new TextEncoder().encode("hello"), TAB, TAB.url), null);
    assert.strictEqual(shotSubject(new TextEncoder().encode("hello"), TAB, "full"), null);
  });

  it("names a page by its tab", () => {
    assert.deepStrictEqual(pageSubject(TAB), {
      kind: "page",
      tabId: 7,
      title: "File over app",
      url: TAB.url,
    });
  });

  it("is nothing for a tab whose page no save takes, so no card opens for it", () => {
    assert.strictEqual(pageSubject({ ...TAB, url: "chrome://settings" }), null);
    assert.strictEqual(pageSubject({ ...TAB, url: undefined }), null);
  });
});
