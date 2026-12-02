import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { mdLinkTarget, mdLinkUrl } from "./link-extract.ts";

describe(mdLinkUrl.name, () => {
  it("writes a path `mdLinkTarget` reads back as itself", () => {
    for (const path of [
      "assets/Invoice #12.pdf",
      "assets/a%20b.pdf",
      "assets/100%.pdf",
      "a b.md",
    ]) {
      assert.strictEqual(mdLinkTarget(mdLinkUrl(path)), path, path);
    }
  });
});

describe(mdLinkTarget.name, () => {
  it("names the path an md url points at, percent-decoded, its anchor left off", () => {
    assert.strictEqual(mdLinkTarget("My%20Note.md#top"), "My Note.md");
    assert.strictEqual(mdLinkTarget("../../a/x%20y.png"), "../../a/x y.png");
    assert.strictEqual(mdLinkTarget("note"), "note");
  });

  it("keeps a url that does not decode as it was written", () => {
    assert.strictEqual(mdLinkTarget("bad%zz.md"), "bad%zz.md");
  });

  it("names nothing for an external, protocol-relative or same-note url", () => {
    for (const url of [
      "https://example.com/x.md",
      "mailto:a@b.c",
      "C:\\notes\\x.md",
      "//cdn.example.com/x.md",
      "#heading",
      "",
    ]) {
      assert.strictEqual(mdLinkTarget(url), null, url);
    }
  });
});
