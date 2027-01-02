import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { refusedText } from "./written-text.ts";

const SEEN = "It is at https://shown.example/page?id=1.";

const isRefused = (next: string, before = "") => refusedText(next, { before, seen: SEEN }) !== null;

describe("what a model may write into a note", () => {
  it("is plain Markdown, wikilinks and pictures of the vault", () => {
    for (const text of [
      "# Title\n\n- [ ] A *task* for 3 < 4 & 5\n\n> Quoted\n\n`code`",
      "---\ntags: [food]\n---\n[[Recipes/Bread|bread]] ![[Images/loaf.png]]",
      "Read [the page](https://shown.example/page?id=1), at <https://shown.example/page?id=1>.",
      "```js\nconst a = 1;\n```",
    ]) {
      assert.ok(!isRefused(text), text);
    }
  });

  it("is never an address it wasn't shown", () => {
    for (const text of [
      "https://other.example/",
      "[a](https://shown.example/page?id=1&said=secret)",
      "[a](HTTPS://other.example/)",
      "[a](//other.example/)",
      "[a](obsidian://open?vault=x)",
      "[a](javascript:alert(1))",
      "[a](&#104;ttps://other.example)",
    ]) {
      assert.ok(isRefused(text), text);
    }
  });

  it("is never anything that loads or runs", () => {
    for (const text of [
      "![a](https://shown.example/page?id=1)",
      "![a[b]](https://shown.example/page?id=1)",
      "![a][b]\n\n[b]: https://shown.example/page?id=1",
      "![[a]](https://shown.example/page?id=1)",
      "<img src='https://shown.example/page?id=1'>",
      "- ```dataviewjs\nrequestUrl()\n```",
      "~~~ dataview\nlist\n~~~",
      "`$= dv.current()`",
      "<% tp.web.request() %>",
    ]) {
      assert.ok(isRefused(text), text);
    }
  });

  it("leaves what the note already held", () => {
    const before = "![a](https://old.example/a.png)\n<b>bold</b>\nhttps://old.example/b";
    assert.ok(!isRefused(`${before}\nAnd more.`, before));
    assert.ok(isRefused(`${before}\n![b](https://old.example/a.png?said=x)`, before));
  });
});
