import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sharedLink } from "./shared-link.ts";

describe("the link an app shares", () => {
  for (const [how, search, link] of [
    ["as a link", { url: "https://a.example/1" }, "https://a.example/1"],
    [
      "in the text, after its own words",
      { text: "Look at this\nhttps://a.example/1?b=c via App", title: "Look" },
      "https://a.example/1?b=c",
    ],
    ["nowhere", { text: "Just words", url: "" }, null],
    ["as something other than a page", { url: "obsidian://open" }, null],
  ] as const) {
    it(`is found ${how}`, () => {
      assert.strictEqual(sharedLink(search), link);
    });
  }
});
