import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { entryTextOf, pillFromEntry } from "@repo/editor/formulas/formula-entry";

const NONE: ReadonlySet<string> = new Set();

describe("what an entry spells", () => {
  it("is a formula, with or without the = a person may lead it with", () => {
    assert.deepStrictEqual(pillFromEntry("2+2", NONE), { source: "2+2" });
    assert.deepStrictEqual(pillFromEntry(" =1000*12 ", NONE), { source: "1000*12" });
  });

  it("is a named pill, whose source is a formula or any text", () => {
    assert.deepStrictEqual(pillFromEntry("budget=5000", NONE), { name: "budget", source: "5000" });
    assert.deepStrictEqual(pillFromEntry("time = 9am", NONE), { name: "time", source: "9am" });
  });

  it("is a formula over names only when a pill holds every one of them", () => {
    const names = new Set(["price", "qty"]);
    assert.deepStrictEqual(pillFromEntry("price*qty", names), { source: "price*qty" });
    assert.strictEqual(pillFromEntry("price*tax", names), null);
    assert.strictEqual(pillFromEntry("hello", NONE), null);
    assert.deepStrictEqual(pillFromEntry("hello", new Set(["hello"])), { source: "hello" });
  });

  it("names a pill ahead of the ones it reads", () => {
    assert.deepStrictEqual(pillFromEntry("total=price*qty", NONE), {
      name: "total",
      source: "price*qty",
    });
  });

  it("is no pill for prose, a name with nothing after it, or nothing at all", () => {
    assert.strictEqual(pillFromEntry("hello world", NONE), null);
    assert.strictEqual(pillFromEntry("total=", NONE), null);
    assert.strictEqual(pillFromEntry("2+2|4", NONE), null);
    assert.strictEqual(pillFromEntry("  ", NONE), null);
  });

  it("reads back from a pill as it was typed", () => {
    assert.strictEqual(entryTextOf({ name: "budget", source: "5000" }), "budget=5000");
    assert.strictEqual(entryTextOf({ source: "2+2" }), "2+2");
  });
});
