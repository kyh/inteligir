import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  bytesFolderPath,
  COVERS_DIR,
  fileKindOf,
  isBytesFolderPath,
  isItemKind,
  ITEM_KINDS,
  keptFileType,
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

describe("the web rule", () => {
  it("says the web rule", () => {
    assert.strictEqual(WEB_URL_RULE, "Only web links (http or https) can be saved.");
  });
});
