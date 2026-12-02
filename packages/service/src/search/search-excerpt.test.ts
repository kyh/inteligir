import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { excerptAround, passageIn, termMatch } from "./search-excerpt.ts";
import { planSearchQuery } from "./search-query.ts";

const passageOf = (text: string, query: string) =>
  passageIn(text, termMatch(planSearchQuery(query)[0]?.terms ?? []));

describe("a hit's passage", () => {
  it("is the first line holding a term, its stem or its typed prefix, across terminators", () => {
    const body = "# Title\r\n\r\nnothing here\rI was exhausted lately\nmore\n";
    assert.strictEqual(passageOf(body, "exhausting"), "I was exhausted lately");
    assert.strictEqual(passageOf(body, "exha"), "I was exhausted lately");
    assert.strictEqual(passageOf(body, "absent"), null);
  });

  it("holds the match however far into its line it sits", () => {
    const line = `${"filler ".repeat(60)}the needle sits here${" and more".repeat(30)}`;
    assert.strictEqual(
      passageOf(line, "needle"),
      `… ${"filler ".repeat(5)}the needle sits here${" and more".repeat(7)} and mo…`,
    );
  });

  it("finds a word written with marks by the spelling the index folds it to", () => {
    assert.strictEqual(passageOf("una acción rápida", "accion"), "una acción rápida");
  });
});

describe("the excerpt around a match", () => {
  it("clips both sides and marks the cut", () => {
    const line = `${"a".repeat(60)}NEEDLE${"b".repeat(120)}`;
    assert.strictEqual(
      excerptAround(line, { length: 6, offset: 60 }),
      `…${"a".repeat(40)}NEEDLE${"b".repeat(80)}…`,
    );
  });
});
