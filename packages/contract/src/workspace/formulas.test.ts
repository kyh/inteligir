import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formulaJson, num, parseFormula, runFormula, text, textDate } from "./formulas.ts";
import type { FormulaValue } from "./formulas.ts";

const NOW = new Date(2026, 11, 19, 9, 30).getTime();

const PROPS = new Map<string, FormulaValue>([
  ["Points", num(3)],
  ["Name", text("Plan Q1")],
  ["Due", textDate("2026-12-25") ?? num(0)],
  ["Done", { kind: "boolean", value: true }],
  ["Someday", { kind: "empty" }],
]);

const run = (source: string) => {
  const parsed = parseFormula(source);

  assert.equal(parsed.kind, "parsed", source);

  if (parsed.kind !== "parsed") {
    return null;
  }

  const result = runFormula(parsed.node, { now: NOW, prop: (name) => PROPS.get(name) });

  return result.kind === "value" ? formulaJson(result.value) : { refused: result.message };
};

describe("formulas", () => {
  it("works out arithmetic over properties", () => {
    assert.equal(run('prop("Points") * 2 + 1'), 7);
    assert.equal(run('round(prop("Points") / 7, 2)'), 0.43);
    assert.equal(run("2 ** 3"), 8);
    assert.equal(run("round(-0.4)"), 0);
  });

  it("joins text and calls methods on their object", () => {
    assert.equal(run('prop("Name") + " (" + prop("Points") + ")"'), "Plan Q1 (3)");
    assert.equal(run('prop("Name").upper()'), "PLAN Q1");
    assert.equal(run('prop("Name").length()'), 7);
  });

  it("branches with if, ifs, ternaries and word operators", () => {
    assert.equal(run('if(prop("Done"), "✓", "")'), "✓");
    assert.equal(run('ifs(prop("Points") > 5, "big", prop("Points") > 2, "mid", "small")'), "mid");
    assert.equal(run('prop("Points") > 1 and not prop("Done") ? "a" : "b"'), "b");
  });

  it("does date math in the device's own days", () => {
    assert.deepEqual(run('dateAdd(prop("Due"), 1, "weeks")'), { end: null, start: "2027-01-01" });
    assert.equal(run('dateBetween(prop("Due"), today(), "days")'), 6);
    assert.equal(run('formatDate(prop("Due"), "YYYY/MM/DD")'), "2026/12/25");
    assert.equal(run('month(prop("Due"))'), 12);
  });

  it("never calls a missing date early or late", () => {
    assert.equal(run('if(prop("Someday") < today(), "Late", "")'), "");
    assert.equal(run('prop("Someday") > today()'), false);
    assert.equal(run('prop("Due") > prop("Someday")'), false);
  });

  it("counts whole days across a clock change, and part months as none", () => {
    assert.equal(run('dateBetween("2026-03-10", "2026-03-07", "days")'), 3);
    assert.equal(run('dateBetween("2026-11-03", "2026-10-31", "days")'), 3);
    assert.equal(run('dateBetween("2026-12-01", "2026-12-19", "months")'), 0);
    assert.equal(run('dateBetween("2026-10-19", "2026-12-19", "months")'), -2);
  });

  it("keeps a shift by months in the month it lands on", () => {
    assert.deepEqual(run('dateAdd("2026-01-31", 1, "months")'), {
      end: null,
      start: "2026-02-28",
    });
    assert.deepEqual(run('dateSubtract("2028-02-29", 1, "years")'), {
      end: null,
      start: "2027-02-28",
    });
  });

  it("replaces with the words given, whatever signs they hold", () => {
    assert.equal(run('replace("cost: x", "x", "$& or $$5")'), "cost: $& or $$5");
    assert.equal(run('replaceAll("x x", "x", "$&")'), "$& $&");
  });

  it("works over lists", () => {
    assert.equal(run("sum([1, 2, 3])"), 6);
    assert.equal(run('join(unique(["a", "b", "a"]), "-")'), "a-b");
    assert.equal(run('contains(["x", "y"], "y")'), true);
  });

  it("says why it can't run, rather than throwing", () => {
    assert.deepEqual(run('prop("Missing")'), { refused: "There's no property “Missing”." });
    assert.deepEqual(run("launch()"), { refused: "Formulas have no function “launch”." });
    assert.equal(parseFormula("1 +").kind, "refused");
    assert.equal(parseFormula("a = 1").kind, "refused");
  });
});
