import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  coerceValue,
  inferredType,
  newDef,
  propertyRemoved,
  propertySaved,
  typeProperties,
  withOptionsOf,
} from "./properties.ts";

describe(coerceValue.name, () => {
  it("reads a value as its type where a person would, and refuses one it can't", () => {
    assert.strictEqual(coerceValue("number", "42"), 42);
    assert.strictEqual(coerceValue("number", "many"), null);
    assert.strictEqual(coerceValue("checkbox", "Yes"), true);
    assert.deepStrictEqual(coerceValue("multi_select", "One"), ["One"]);
    assert.strictEqual(coerceValue("select", ["One", "Two"]), "One");
    assert.deepStrictEqual(coerceValue("date", "2026-12-19 09:30"), {
      end: null,
      start: "2026-12-19T09:30",
    });
    assert.strictEqual(coerceValue("date", "soon"), null);
    assert.strictEqual(coerceValue("url", "not a link"), null);
    assert.strictEqual(coerceValue("text", 7), "7");
  });
});

describe(inferredType.name, () => {
  it("types a name by its first value", () => {
    assert.strictEqual(inferredType(true), "checkbox");
    assert.strictEqual(inferredType(3), "number");
    assert.strictEqual(inferredType(["a"]), "multi_select");
    assert.strictEqual(inferredType("2026-01-02"), "date");
    assert.strictEqual(inferredType("https://example.com"), "url");
    assert.strictEqual(inferredType("hello"), "text");
  });
});

describe(withOptionsOf.name, () => {
  it("adds the options a value names that the property lacks, in any case once", () => {
    const def = withOptionsOf(newDef("Stage", "select"), "Draft");
    const again = withOptionsOf(def, "draft");

    assert.strictEqual(again, def);
    assert.partialDeepStrictEqual(withOptionsOf(newDef("Status", "status"), "Blocked"), {
      options: [
        { name: "Not started" },
        { name: "In progress" },
        { name: "Done" },
        { group: "todo", name: "Blocked" },
      ],
    });
  });
});

describe(typeProperties.name, () => {
  it("keeps a value under its property's own name and refuses one of another type", () => {
    const typed = typeProperties([newDef("Due", "date")], { due: "2026-12-19", Done: true });

    assert.deepStrictEqual(typed, {
      defs: [newDef("Due", "date"), newDef("Done", "checkbox")],
      kind: "typed",
      properties: { Done: true, Due: { end: null, start: "2026-12-19" } },
    });
    assert.deepStrictEqual(typeProperties([newDef("Due", "date")], { Due: "later" }), {
      kind: "refused",
      name: "Due",
      type: "date",
    });
  });
});

describe(propertySaved.name, () => {
  it("renames and retypes a property on every file, and refuses a name another holds", () => {
    const defs = [newDef("Points", "text"), newDef("Due", "date")];
    const saved = propertySaved(defs, { name: "points", property: newDef("Score", "number") });

    assert.ok(saved.kind === "saved" && saved.rewrite !== null);
    assert.deepStrictEqual(saved.rewrite.next({ Other: 1, Points: "4" }), { Other: 1, Score: 4 });
    assert.deepStrictEqual(saved.rewrite.next({ Points: "four" }), {});
    assert.deepStrictEqual(
      propertySaved(defs, { name: "Points", property: newDef("Due", "text") }),
      { kind: "refused", reason: "conflict" },
    );
  });
});

describe(propertyRemoved.name, () => {
  it("drops a property and its values, and answers none for a name it lacks", () => {
    const removed = propertyRemoved([newDef("Due", "date")], "DUE");

    assert.deepStrictEqual(removed?.defs, []);
    assert.deepStrictEqual(removed?.rewrite.next({ Due: "x", Kept: 1 }), { Kept: 1 });
    assert.strictEqual(propertyRemoved([], "Due"), null);
  });
});
