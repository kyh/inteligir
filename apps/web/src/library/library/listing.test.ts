import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { listingQuery, saveTagsOf } from "./listing.ts";

describe("the grid's listing query", () => {
  it("narrows to the chip's kind only when one is pressed", () => {
    const all = { filter: {}, scope: { kind: "all" }, sort: "title", words: null } as const;
    assert.partialDeepStrictEqual(listingQuery({ ...all, kind: "pdf" }), {
      kinds: ["pdf"],
      sort: "title",
    });
    assert.ok(!("kinds" in listingQuery({ ...all, kind: null })));
  });

  it("asks the address's words, and none without them", () => {
    const all = { filter: {}, kind: null, scope: { kind: "all" }, sort: "title" } as const;
    assert.partialDeepStrictEqual(listingQuery({ ...all, words: "tidal" }), { words: "tidal" });
    assert.ok(!("words" in listingQuery({ ...all, words: null })));
  });

  it("asks the address's filter only when it narrows anything", () => {
    const all = { kind: null, scope: { kind: "all" }, sort: "title", words: null } as const;
    assert.partialDeepStrictEqual(listingQuery({ ...all, filter: { highlighted: true } }), {
      filter: { highlighted: true },
    });
    assert.ok(!("filter" in listingQuery({ ...all, filter: {} })));
  });
});

describe("a scope", () => {
  it("tags a save from it", () => {
    assert.deepStrictEqual(saveTagsOf({ kind: "tag", tag: "papers" }), ["papers"]);
  });
});
