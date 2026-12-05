import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fileFields, noteFields, stubFields } from "../library/item-makes.ts";
import type { LibraryItemFields } from "../library/library-item.ts";
import { NEW_LIST } from "../library/list-settings.ts";
import {
  bytesFolderPath,
  COVERS_DIR,
  fileKindOf,
  isBytesFolderPath,
  isItemKind,
  ITEM_KINDS,
  keptFileType,
  kindHolds,
  kindProvenBy,
  mediaTypeOfName,
  UNKNOWN_FILE_TYPE,
  URL_ITEM_KINDS,
  WEB_URL_RULE,
} from "./item-kind.ts";

describe("item kinds", () => {
  it("names every kind once, the url kinds among them", () => {
    assert.strictEqual(new Set(ITEM_KINDS).size, ITEM_KINDS.length);

    for (const kind of URL_ITEM_KINDS) {
      assert.strictEqual(isItemKind(kind), true);
    }

    assert.strictEqual(isItemKind("bookmark"), false);
    assert.strictEqual(isItemKind("Link"), false);
  });

  for (const [path, expected] of [
    ["assets/IMG_2041.PNG", "image"],
    ["photo.heic", "image"],
    ["Lecture notes.pdf", "pdf"],
    ["clip.MOV", "video"],
    ["song.mp3", "audio"],
    ["archive.zip", "file"],
    ["Makefile", "file"],
    ["note.md", null],
    ["todo.txt", null],
    [".obsidian/app.json", null],
    ["folder/.DS_Store", null],
  ] as const) {
    it(`${path} is ${expected}`, () => {
      assert.strictEqual(fileKindOf(path), expected);
    });
  }

  it("keeps a file as the type it came with, or as plain bytes when that is none", () => {
    assert.strictEqual(keptFileType("image/png"), "image/png");
    assert.strictEqual(keptFileType(""), UNKNOWN_FILE_TYPE);
    assert.strictEqual(UNKNOWN_FILE_TYPE, "application/octet-stream");
  });

  it("reads a type from every extension it goes by", () => {
    assert.deepStrictEqual(["a.ogg", "b.OGA", "c.opus"].map(mediaTypeOfName), [
      "audio/ogg",
      "audio/ogg",
      "audio/ogg",
    ]);
    assert.strictEqual(mediaTypeOfName("no-extension"), null);
  });

  it("spells the library's own places", () => {
    assert.strictEqual(COVERS_DIR, "assets/covers");
  });

  it("writes a file in a folder of its bytes that an import reads as that file", () => {
    const path = bytesFolderPath("0123456789abcdef".repeat(4), "Report 2026.pdf");
    assert.strictEqual(path, "assets/0123456789abcdef/Report 2026.pdf");
    assert.strictEqual(isBytesFolderPath(path), true);
  });
});

describe("what a kind holds", () => {
  const FILED = { parentId: null, savedAt: 1, tags: [] };
  const SHA = "a".repeat(64);
  const URL = "https://example.com/a";
  const note = noteFields({ ...FILED, title: "Note" });
  const link = stubFields({ ...FILED, url: URL });
  const fileOf = (name: string, mime: string) => fileFields({ ...FILED, mime, name, sha: SHA });
  const pdf = fileOf("a.pdf", "application/pdf");

  for (const [name, fields] of [
    ["a note", note],
    ["a note carrying an address", { ...note, url: URL }],
    ["a link", link],
    ["a video by its address", { ...link, kind: "video" }],
    ["a recording by its address", { ...link, kind: "audio" }],
    ["a pdf", pdf],
    ["a pdf with an edited copy", { ...pdf, editedSha: SHA }],
    ["an image", fileOf("a.png", "image/png")],
    ["a video file", fileOf("a.mp4", "video/mp4")],
    ["a recording's file", fileOf("a.mp3", "audio/mpeg")],
    ["any other file", fileOf("a.zip", "application/zip")],
    ["a link a fill found to be a pdf", { ...pdf, url: URL }],
    ["a video with its address and its file", { ...fileOf("a.mp4", "video/mp4"), url: URL }],
    ["a folder", { ...note, kind: "folder" }],
    ["a list", { ...note, kind: "list", list: NEW_LIST }],
  ] satisfies [string, LibraryItemFields][]) {
    it(`takes ${name}`, () => {
      assert.strictEqual(kindHolds(fields), true);
    });
  }

  for (const [name, fields] of [
    ["a link with no address", { ...note, kind: "link" }],
    ["a link with a file", { ...pdf, kind: "link", url: URL }],
    ["a video with neither an address nor a file", { ...note, kind: "video" }],
    ["a pdf with no file", { ...link, kind: "pdf" }],
    ["an image with no file", { ...note, kind: "image" }],
    ["a note with a file", { ...pdf, kind: "note" }],
    ["a note with a list's settings", { ...note, list: NEW_LIST }],
    ["a list with no settings", { ...note, kind: "list" }],
    ["a list with an address", { ...note, kind: "list", list: NEW_LIST, url: URL }],
    ["a folder with an address", { ...note, kind: "folder", url: URL }],
    ["a folder with a file", { ...pdf, kind: "folder" }],
    ["an edited copy of an image", { ...fileOf("a.png", "image/png"), editedSha: SHA }],
    ["an edited copy of no file", { ...link, editedSha: SHA, kind: "pdf" }],
  ] satisfies [string, LibraryItemFields][]) {
    it(`refuses ${name}`, () => {
      assert.strictEqual(kindHolds(fields), false);
    });
  }

  it("says which kinds a file proves, and which an address", () => {
    assert.deepStrictEqual(
      ITEM_KINDS.filter((kind) => kindProvenBy(kind, "file")),
      ["video", "audio", "image", "pdf", "file"],
    );
    assert.deepStrictEqual(
      ITEM_KINDS.filter((kind) => kindProvenBy(kind, "url")),
      [...URL_ITEM_KINDS],
    );
  });
});

describe("the web rule", () => {
  it("says the web rule", () => {
    assert.strictEqual(WEB_URL_RULE, "Only web links (http or https) can be saved.");
  });
});
