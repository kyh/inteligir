import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { decodeText } from "./decode-text.ts";

const latin1 = (text: string) =>
  Uint8Array.from(text, (character) => character.codePointAt(0) ?? 0);

const utf8 = (text: string) => new TextEncoder().encode(text);

const utf16le = (text: string) =>
  [...text].flatMap((character) => {
    const unit = character.codePointAt(0) ?? 0;

    return [unit % 256, Math.floor(unit / 256)];
  });

describe(decodeText.name, () => {
  it("reads UTF-8 when nothing names a charset", () => {
    assert.strictEqual(decodeText(utf8("<p>café — ok</p>"), null), "<p>café — ok</p>");
  });

  it("honours the response's declared charset", () => {
    assert.strictEqual(decodeText(latin1("<p>café</p>"), "iso-8859-1"), "<p>café</p>");
  });

  it("reads a meta charset in the first 1024 bytes, either spelling", () => {
    assert.strictEqual(
      decodeText(latin1('<meta charset="windows-1252"><p>café</p>'), null),
      '<meta charset="windows-1252"><p>café</p>',
    );
    assert.ok(
      decodeText(
        latin1('<meta http-equiv="Content-Type" content="text/html; charset=ISO-8859-1"><p>é</p>'),
        null,
      ).includes("<p>é</p>"),
    );
  });

  it("ignores a meta charset past the first 1024 bytes", () => {
    const page = latin1(`${" ".repeat(1100)}<meta charset="windows-1252"><p>café</p>`);
    assert.ok(decodeText(page, null).includes("caf�"));
  });

  it("lets a byte-order mark win over every declaration", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...utf8("<p>é</p>")]);
    assert.strictEqual(decodeText(bytes, "iso-8859-1"), "<p>é</p>");
    const utf16 = new Uint8Array([0xff, 0xfe, ...utf16le("<p>é</p>")]);
    assert.strictEqual(decodeText(utf16, null), "<p>é</p>");
  });

  it("falls through a label no decoder knows, and never throws", () => {
    assert.strictEqual(decodeText(utf8("<p>é</p>"), "x-no-such-charset"), "<p>é</p>");
    assert.ok(decodeText(utf8('<meta charset="bogus"><p>é</p>'), null).includes("<p>é</p>"));
    assert.strictEqual(decodeText(new Uint8Array([0xff, 0xff, 0x41]), null), "��A");
  });

  it("refuses UTF-16 from a meta tag, which an ASCII prescan could not have read", () => {
    assert.ok(decodeText(utf8('<meta charset="utf-16"><p>é</p>'), null).includes("<p>é</p>"));
  });
});
