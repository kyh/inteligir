import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { displaysOf } from "./displays.ts";
import {
  evaluateExpression,
  isPillName,
  namesIn,
  parseExpression,
  renameIn,
} from "./expression.ts";
import { formatResult } from "./format-result.ts";

const evaluate = (source: string) => {
  const tree = parseExpression(source);

  return tree === null ? null : evaluateExpression(tree, () => null);
};

const names = (source: string) => {
  const tree = parseExpression(source);

  return tree === null ? null : namesIn(tree);
};

describe("the formula grammar (the prompt's own examples)", () => {
  it("computes plain arithmetic", () => {
    assert.strictEqual(evaluate("2+2"), 4);
    assert.strictEqual(evaluate("1000*12"), 12_000);
    assert.strictEqual(evaluate("28"), 28);
  });

  it("honors precedence and parentheses", () => {
    assert.strictEqual(evaluate("2+3*4"), 14);
    assert.strictEqual(evaluate("(2+3)*4"), 20);
    assert.strictEqual(evaluate("10-2-3"), 5);
    assert.strictEqual(evaluate("12/4/3"), 1);
  });

  it("parses $, thousands commas, %, and k/m/b suffixes", () => {
    assert.strictEqual(evaluate("$5,000"), 5000);
    assert.strictEqual(evaluate("1,234.5"), 1234.5);
    assert.strictEqual(evaluate("50%"), 0.5);
    assert.strictEqual(evaluate("2k"), 2000);
    assert.strictEqual(evaluate("1.5m"), 1_500_000);
    assert.strictEqual(evaluate("2b"), 2_000_000_000);
  });

  it("accepts uppercase suffixes and suffix-percent composition", () => {
    assert.strictEqual(evaluate("5K"), 5000);
    assert.strictEqual(evaluate("1.5M"), 1_500_000);
    assert.strictEqual(evaluate("5k%"), 50);
  });

  it("allows unary minus as a factor", () => {
    assert.strictEqual(evaluate("-5+8"), 3);
    assert.strictEqual(evaluate("2*-3"), -6);
  });

  it("reads a word as the name of a pill, and a number's suffix as the number's", () => {
    assert.deepStrictEqual(names("price*qty"), ["price", "qty"]);
    assert.deepStrictEqual(names("(base_size+h1)/2"), ["base_size", "h1"]);
    assert.deepStrictEqual(names("rate-fee"), ["rate", "fee"]);
    assert.deepStrictEqual(names("2k*k"), ["k"]);
    assert.deepStrictEqual(names("time"), ["time"]);
  });

  it("refuses what it excludes, which is text", () => {
    assert.strictEqual(parseExpression("9am"), null);
    assert.strictEqual(parseExpression("9am-930am"), null);
    assert.strictEqual(parseExpression("sum(1,2)"), null);
    assert.strictEqual(parseExpression("2^3"), null);
    assert.strictEqual(parseExpression("price qty"), null);
    assert.strictEqual(parseExpression("1,23"), null);
    assert.strictEqual(parseExpression(""), null);
  });

  it("has no value for a division by zero, or for a name with none", () => {
    assert.strictEqual(evaluate("1/0"), null);
    assert.strictEqual(evaluate("price*2"), null);
  });

  it("takes a name a source can spell, and no other", () => {
    assert.strictEqual(["budget", "base_size", "h1"].every(isPillName), true);
    assert.strictEqual(["", "1st", "rate-fee", "my total", "total="].some(isPillName), false);
  });
});

describe("a name respelled in a source", () => {
  it("changes every read of it, and no longer name that holds it", () => {
    assert.strictEqual(renameIn("price*qty + price", "price", "cost"), "cost*qty + cost");
    assert.strictEqual(renameIn("prices*price_2", "price", "cost"), "prices*price_2");
    assert.strictEqual(renameIn("2k*k", "k", "kilo"), "2k*kilo");
  });

  it("leaves text as it was written", () => {
    assert.strictEqual(renameIn("price is high", "price", "cost"), "price is high");
  });
});

describe("result formatting", () => {
  it("uses thousands separators and at most two decimals, undecorated", () => {
    assert.strictEqual(formatResult(12_000), "12,000");
    assert.strictEqual(formatResult(4), "4");
    assert.strictEqual(formatResult(1 / 3), "0.33");
    assert.strictEqual(formatResult(5000), "5,000");
    assert.strictEqual(formatResult(-0), "0");
  });
});

describe("what an item's pills show", () => {
  it("is each formula's value", () => {
    assert.deepStrictEqual(displaysOf([{ source: "2+2" }, { source: "1000*12" }]), ["4", "12,000"]);
  });

  it("reads another pill by its name, wherever in the item it stands", () => {
    assert.deepStrictEqual(
      displaysOf([
        { name: "total", source: "price*qty" },
        { name: "price", source: "5" },
        { name: "qty", source: "3" },
        { source: "total+1" },
      ]),
      ["15", "5", "3", "16"],
    );
  });

  it("is the text of a source that is no formula, and of a pill that only names one", () => {
    assert.deepStrictEqual(
      displaysOf([{ name: "time", source: "9am" }, { source: "time" }, { source: "time+1" }]),
      ["9am", "9am", "time+1"],
    );
  });

  it("is the pill's own source where it has no value", () => {
    assert.deepStrictEqual(displaysOf([{ source: "price*2" }, { source: "1/0" }]), [
      "price*2",
      "1/0",
    ]);
  });

  it("is the source of each pill in a loop, and of each that reads one", () => {
    assert.deepStrictEqual(
      displaysOf([
        { name: "a", source: "b+1" },
        { name: "b", source: "a+1" },
        { source: "a*2" },
        { name: "c", source: "d" },
        { name: "d", source: "c" },
      ]),
      ["b+1", "a+1", "a*2", "d", "c"],
    );
  });

  it("reads the first pill to hold a name two of them hold", () => {
    assert.deepStrictEqual(
      displaysOf([{ name: "x", source: "1" }, { name: "x", source: "2" }, { source: "x*10" }]),
      ["1", "2", "10"],
    );
  });
});
