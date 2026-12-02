import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { heifOf, pngOf } from "../test-support/picture-heads.test-utils.ts";
import { pixelSize, sniffMedia } from "./sniff-media.ts";

const bytes = (...values: number[]) => new Uint8Array(values) satisfies Uint8Array;

const ascii = (text: string) => new TextEncoder().encode(text);

describe(sniffMedia.name, () => {
  for (const [input, mediaType] of [
    [bytes(0xff, 0xd8, 0xff, 0xe0), "image/jpeg"],
    [pngOf(1, 1), "image/png"],
    [ascii("GIF89a......"), "image/gif"],
    [ascii("RIFF\u0000\u0000\u0000\u0000WEBPVP8 "), "image/webp"],
    [ascii("\u0000\u0000\u0000\u0018ftypavif"), "image/avif"],
    [ascii("\u0000\u0000\u0000\u0018ftypheic"), "image/heic"],
    [ascii("%PDF-1.7\n"), "application/pdf"],
    [
      ascii('<?xml version="1.0"?>\n<!-- a comment -->\n<svg xmlns="http://www.w3.org/2000/svg"/>'),
      "image/svg+xml",
    ],
  ] as const) {
    it(`reads a ${mediaType} by its bytes`, () => {
      assert.strictEqual(sniffMedia(input)?.mediaType, mediaType);
    });
  }

  it("reads nothing else, whatever the site claims", () => {
    assert.strictEqual(sniffMedia(ascii("<!doctype html><p>a page</p>")), null);
    assert.strictEqual(sniffMedia(ascii("PK\u0003\u0004")), null);
  });
});

describe(pixelSize.name, () => {
  it("reads a picture's size from its header", () => {
    assert.deepStrictEqual(pixelSize(pngOf(640, 400), "image/png"), { height: 400, width: 640 });
    const gif = new Uint8Array([...ascii("GIF89a"), 0x40, 0x01, 0xc8, 0x00]);
    assert.deepStrictEqual(pixelSize(gif, "image/gif"), { height: 200, width: 320 });
    const jpeg = bytes(0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0x90, 0x02, 0x58, 0x03);
    assert.deepStrictEqual(pixelSize(jpeg, "image/jpeg"), { height: 400, width: 600 });
  });

  it("reads an AVIF's and a HEIC's size from its item properties, a grid's as its whole picture", () => {
    assert.deepStrictEqual(pixelSize(heifOf("avif", [[1, 1]]), "image/avif"), {
      height: 1,
      width: 1,
    });

    const grid = heifOf("heic", [
      [512, 512],
      [4032, 3024],
      [320, 240],
    ]);

    assert.deepStrictEqual(pixelSize(grid, "image/heic"), { height: 3024, width: 4032 });
  });

  it("reads a HEIF's head alone, wherever its sizes sit", () => {
    assert.strictEqual(pixelSize(heifOf("avif", [[640, 400]], 64 * 1024), "image/avif"), null);
  });

  it("answers null for a vector picture or a header it cannot read", () => {
    assert.strictEqual(pixelSize(ascii("<svg/>"), "image/svg+xml"), null);
    assert.strictEqual(pixelSize(bytes(1, 2), "image/png"), null);
    assert.strictEqual(pixelSize(ascii("\u0000\u0000\u0000\u0018ftypavif"), "image/avif"), null);
  });
});
