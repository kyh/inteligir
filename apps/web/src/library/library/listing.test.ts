import { describe, expect, it } from "vitest";

import { listingQuery, saveTagsOf } from "./listing.ts";

describe("the grid's listing query", () => {
  it("narrows to the chip's kind only when one is pressed", () => {
    const all = { filter: {}, scope: { kind: "all" }, sort: "title", words: null } as const;
    expect(listingQuery({ ...all, kind: "pdf" })).toMatchObject({ kinds: ["pdf"], sort: "title" });
    expect(listingQuery({ ...all, kind: null })).not.toHaveProperty("kinds");
  });

  it("asks the address's words, and none without them", () => {
    const all = { filter: {}, kind: null, scope: { kind: "all" }, sort: "title" } as const;
    expect(listingQuery({ ...all, words: "tidal" })).toMatchObject({ words: "tidal" });
    expect(listingQuery({ ...all, words: null })).not.toHaveProperty("words");
  });

  it("asks the address's filter only when it narrows anything", () => {
    const all = { kind: null, scope: { kind: "all" }, sort: "title", words: null } as const;
    expect(listingQuery({ ...all, filter: { highlighted: true } })).toMatchObject({
      filter: { highlighted: true },
    });
    expect(listingQuery({ ...all, filter: {} })).not.toHaveProperty("filter");
  });
});

describe("a scope", () => {
  it("tags a save from it", () => {
    expect(saveTagsOf({ kind: "tag", tag: "papers" })).toStrictEqual(["papers"]);
  });
});
