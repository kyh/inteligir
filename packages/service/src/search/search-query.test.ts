import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { planSearchQuery, stemToken, tokenize } from "./search-query.ts";

const plans = (query: string) =>
  planSearchQuery(query).map((planned) =>
    planned.terms
      .map((term) => (term.prefix ? `${term.token}*` : term.token))
      .join(planned.match === "all" ? " AND " : " OR "),
  );

const plan = (query: string) => plans(query)[0];

describe(tokenize.name, () => {
  it("lowercases, folds diacritics, and splits on non-word runs", () => {
    assert.deepStrictEqual(tokenize("Hello, Wörld-42!"), ["hello", "world", "42"]);
    assert.deepStrictEqual(tokenize("Acción Łódź İstanbul"), ["accion", "łodz", "istanbul"]);
    assert.deepStrictEqual(tokenize("Straße søster 东京"), ["straße", "søster", "东京"]);
    assert.deepStrictEqual(tokenize(""), []);
  });
});

describe(stemToken.name, () => {
  it("stems a word to the root its other forms share", () => {
    assert.deepStrictEqual(["interviewing", "interviewers", "interview"].map(stemToken), [
      "interview",
      "interview",
      "interview",
    ]);
  });

  it("leaves a token it has no rule for as the tokenizer handed it over", () => {
    assert.deepStrictEqual(["bm25", "cafe", "_slug_", "42"].map(stemToken), [
      "bm25",
      "cafe",
      "_slug_",
      "42",
    ]);
  });
});

describe(planSearchQuery.name, () => {
  it("has no plan at all for a query with no tokens", () => {
    assert.deepStrictEqual(plans(""), []);
    assert.deepStrictEqual(plans("   "), []);
    assert.deepStrictEqual(plans("*^:-()\"'!&|"), []);
  });

  it("gives every term the stem a whole-word match asks for, and keeps the typed one's literal token", () => {
    assert.deepStrictEqual(planSearchQuery("interviewing candidates")[0]?.terms, [
      { prefix: false, stem: "interview", token: "interviewing" },
      { prefix: true, stem: "candid", token: "candidates" },
    ]);
    assert.deepStrictEqual(planSearchQuery("runn")[0]?.terms, [
      { prefix: true, stem: "runn", token: "runn" },
    ]);
  });

  it("requires every term of a short lookup", () => {
    assert.strictEqual(plan("deploy"), "deploy*");
    assert.strictEqual(plan("deploy runbook"), "deploy AND runbook*");
  });

  it("relaxes a sentence to any term, dropping the function words", () => {
    assert.strictEqual(
      plan("how do I stop feeling burnt out at work"),
      "stop OR feeling OR burnt OR work*",
    );
  });

  it("counts content terms, so stopwords cannot tip a lookup into a sentence", () => {
    assert.strictEqual(plan("the deploy of the runbook"), "deploy AND runbook*");
  });

  it("keeps a query that is nothing but stopwords, as a conjunction", () => {
    assert.deepStrictEqual(plans("how do I"), ["how AND do AND i*"]);
    assert.deepStrictEqual(plans("the"), ["the*"]);
  });

  it("puts a relaxed plan behind a lookup, and nothing behind a sentence", () => {
    assert.deepStrictEqual(plans("deploy runbook"), ["deploy AND runbook*", "deploy OR runbook*"]);
    assert.strictEqual(plans("how do I stop feeling burnt out at work").length, 1);
    assert.deepStrictEqual(plans("sourdough"), ["sourdough*"]);
  });

  it("prefix-matches the token still being typed, and only that one", () => {
    assert.strictEqual(plan("burnout wor"), "burnout AND wor*");
    assert.strictEqual(plan("burnout at"), "burnout");
    assert.strictEqual(plan("work at work"), "work*");
  });
});
