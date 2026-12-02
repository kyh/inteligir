import { describe, expect, it } from "vitest";

import { pageSubject, pictureSubject, shotSubject } from "./subjects.ts";

const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
]);

const TAB = { id: 7, title: "File over app", url: "https://example.test/essays/file-over-app" };

describe("what a save names", () => {
  it("names a screenshot after its page, by title or else by site", () => {
    expect(shotSubject(PNG, TAB)).toMatchObject({
      kind: "picture",
      name: "Screenshot of File over app.png",
      tabId: 7,
      title: "Screenshot of File over app",
    });
    expect(shotSubject(PNG, { ...TAB, title: "  " })).toMatchObject({
      title: "Screenshot of example.test",
    });
  });

  it("carries a picture's bytes as a data address, named after its own address", () => {
    const picture = pictureSubject(PNG, TAB, "https://cdn.example.test/photos/harbour.png");
    expect(picture).toMatchObject({ kind: "picture", name: "harbour.png", title: "" });
    expect(picture?.dataUrl).toBe("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==");
  });

  it("is nothing for bytes that are no picture", () => {
    expect(pictureSubject(new TextEncoder().encode("hello"), TAB, TAB.url)).toBeNull();
    expect(shotSubject(new TextEncoder().encode("hello"), TAB)).toBeNull();
  });

  it("names a page by its tab", () => {
    expect(pageSubject(TAB)).toStrictEqual({
      kind: "page",
      tabId: 7,
      title: "File over app",
      url: TAB.url,
    });
  });
});
