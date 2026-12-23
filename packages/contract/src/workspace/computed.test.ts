import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeRows } from "./computed.ts";
import type { Computed, ComputedRow } from "./computed.ts";
import { newDef } from "./properties.ts";

const row = (id: string, title: string, properties: ComputedRow["properties"]) =>
  ({
    id,
    kind: "md",
    properties,
    savedAt: 0,
    title,
    updatedAt: 0,
    url: null,
  }) satisfies ComputedRow;

const TASKS = [
  row("t1", "Write", { Done: true, Points: 3 }),
  row("t2", "Ship", { Done: false, Points: 5 }),
];

const PROJECT = row("p1", "Launch", { Tasks: ["t1", "t2", "gone"] });

const DEFS = [
  { folderId: null, name: "Tasks", type: "relation" } as const,
  newDef("Points", "number"),
  newDef("Done", "checkbox"),
];

const computed = (columns: readonly Computed[]) =>
  computeRows({
    computed: columns,
    defs: DEFS,
    now: 0,
    related: new Map(TASKS.map((task) => [task.id, task])),
    rows: [PROJECT],
  }).get("p1");

describe(computeRows.name, () => {
  it("rolls up what a relation points at, skipping files that are gone", () => {
    assert.deepEqual(
      computed([
        { calc: "sum", kind: "rollup", name: "Total", property: "Points", relation: "Tasks" },
        { calc: "count", kind: "rollup", name: "Count", property: null, relation: "Tasks" },
        { calc: "show", kind: "rollup", name: "Names", property: null, relation: "Tasks" },
        {
          calc: "percent_checked",
          kind: "rollup",
          name: "Progress",
          property: "Done",
          relation: "Tasks",
        },
      ]),
      { Count: 2, Names: ["Write", "Ship"], Progress: 50, Total: 8 },
    );
  });

  it("lets a formula read a relation's titles and another computed column", () => {
    assert.deepEqual(
      computed([
        { calc: "sum", kind: "rollup", name: "Total", property: "Points", relation: "Tasks" },
        { formula: 'prop("Total") * 10', kind: "formula", name: "Score" },
        { formula: 'join(prop("Tasks"), " + ")', kind: "formula", name: "List" },
      ]),
      { List: "Write + Ship", Score: 80, Total: 8 },
    );
  });

  it("reads words that begin with a date as the words they are", () => {
    const note = row("n1", "Note", { Agenda: "2026-12-25 gala" });

    const values = computeRows({
      computed: [{ formula: 'prop("Agenda")', kind: "formula", name: "Copy" }],
      defs: [newDef("Agenda", "text")],
      now: 0,
      related: new Map(),
      rows: [note],
    });

    assert.deepEqual(values.get("n1"), { Copy: "2026-12-25 gala" });
  });

  it("leaves a formula that names itself empty", () => {
    assert.deepEqual(
      computed([
        { formula: 'prop("B") + 1', kind: "formula", name: "A" },
        { formula: 'prop("A") + 1', kind: "formula", name: "B" },
      ]),
      { A: null, B: null },
    );
  });
});
