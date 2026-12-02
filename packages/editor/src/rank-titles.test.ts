import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { foldTitle, rankTitles } from "./rank-titles.ts";

const ranked = (titles: readonly string[], query: string) =>
  rankTitles(
    titles.map((title) => ({ folded: foldTitle(title), title })),
    query,
  ).map((target) => target.title);

describe(rankTitles.name, () => {
  it("answers every target in listing order for a blank query", () => {
    assert.deepStrictEqual(ranked(["B", "A"], ""), ["B", "A"]);
    assert.deepStrictEqual(ranked(["B", "A"], "   "), ["B", "A"]);
  });

  it("ranks a title prefix, then a word start, then a substring", () => {
    assert.deepStrictEqual(
      ranked(["Unroadmapped", "The road ahead", "Roadmap for 2027", "Other"], "road"),
      ["Roadmap for 2027", "The road ahead", "Unroadmapped"],
    );
  });

  it("keeps the listing's order within a rank", () => {
    assert.deepStrictEqual(ranked(["Road B", "Road A"], "road"), ["Road B", "Road A"]);
  });

  it("matches case- and accent-blind", () => {
    assert.deepStrictEqual(ranked(["Café", "Cafeteria"], "CAFE"), ["Café", "Cafeteria"]);
  });

  it("matches typed words in any order at word starts", () => {
    assert.deepStrictEqual(ranked(["Weekly review", "W"], "rev week"), ["Weekly review"]);
  });

  it("reads the title alone, so a word it does not hold matches nothing", () => {
    assert.deepStrictEqual(ranked(["Apple", "Pear"], "md"), []);
  });
});
