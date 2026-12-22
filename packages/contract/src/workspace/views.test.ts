import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newDef, withOptionsOf } from "./properties.ts";
import { chartPoints, dayOf, runView, viewSchema } from "./views.ts";
import type { View, ViewGroup, ViewRow } from "./views.ts";

const TODAY = "2026-12-19";

const rowOf = (id: string, properties: ViewRow["properties"], title = id) =>
  ({
    id,
    kind: "md",
    properties,
    savedAt: new Date(2026, 11, Number(id.at(-1) ?? "1")).getTime(),
    title,
    updatedAt: 0,
    url: null,
  }) satisfies ViewRow;

const stage = withOptionsOf(withOptionsOf(newDef("Stage", "select"), "Idea"), "Doing");
const DEFS = [stage, newDef("Due", "date"), newDef("Points", "number"), newDef("Done", "checkbox")];

const ROWS = [
  rowOf("a1", { Due: { end: null, start: "2026-12-18" }, Points: 3, Stage: "Doing" }),
  rowOf("b2", { Done: true, Due: { end: null, start: "2026-12-25" }, Points: 5, Stage: "Idea" }),
  rowOf("c3", { Points: 1 }),
];

const view = (extra: Partial<View>) =>
  viewSchema.parse({
    id: "0190a000-0000-7000-8000-000000000001",
    layout: "table",
    name: "Tasks",
    source: { kind: "all" },
    ...extra,
  });

const siteView = (op: "is" | "is_not", value: string) =>
  view({ filter: { match: "all", rules: [{ on: { field: "site" }, op, value }] } });

const ids = (groups: readonly ViewGroup[]) => groups.map((group) => group.rows.map(({ id }) => id));

describe(runView.name, () => {
  it("keeps what every rule keeps, or any, with days relative to today", () => {
    const soon = view({
      filter: {
        match: "all",
        rules: [
          { on: { property: "Due" }, op: "on_or_after", value: "today" },
          { on: { property: "Points" }, op: "greater_than", value: 2 },
        ],
      },
    });

    assert.deepStrictEqual(ids(runView(soon, ROWS, DEFS, TODAY)), [["b2"]]);

    const either = view({
      filter: {
        match: "any",
        rules: [
          { on: { property: "Stage" }, op: "is", value: "doing" },
          { on: { property: "Due" }, op: "is_empty" },
        ],
      },
    });

    assert.deepStrictEqual(ids(runView(either, ROWS, DEFS, TODAY)), [["a1", "c3"]]);
  });

  it("keeps every file under a rule that has nothing to test against yet", () => {
    const unfinished = view({
      filter: { match: "all", rules: [{ on: { property: "Points" }, op: "is", value: "" }] },
    });

    assert.deepStrictEqual(ids(runView(unfinished, ROWS, DEFS, TODAY)), [["a1", "b2", "c3"]]);
  });

  it("keeps a site's pages, its subdomains' too, and nothing without an address", () => {
    const pages = [
      { ...rowOf("a1", {}), url: "https://www.example.com/a" },
      { ...rowOf("b2", {}), url: "https://news.example.com/b" },
      { ...rowOf("c3", {}), url: "https://notexample.com/c" },
      rowOf("d4", {}),
    ];

    assert.deepStrictEqual(ids(runView(siteView("is", "example.com"), pages, DEFS, TODAY)), [
      ["a1", "b2"],
    ]);
    assert.deepStrictEqual(
      ids(runView(siteView("is", "https://Example.com/"), pages, DEFS, TODAY)),
      [["a1", "b2"]],
    );
    assert.deepStrictEqual(ids(runView(siteView("is_not", "example.com"), pages, DEFS, TODAY)), [
      ["c3", "d4"],
    ]);
  });

  it("sorts by options in their order and numbers by size, empty values last", () => {
    const sorted = view({
      sorts: [
        { direction: "asc", on: { property: "Stage" } },
        { direction: "desc", on: { property: "Points" } },
      ],
    });

    assert.deepStrictEqual(ids(runView(sorted, ROWS, DEFS, TODAY)), [["b2", "a1", "c3"]]);
  });

  it("groups by a select in its options' order, keeping empty groups and the unset last", () => {
    const board = runView(
      view({ groupBy: { property: "Stage" }, layout: "board" }),
      ROWS,
      DEFS,
      TODAY,
    );

    assert.deepStrictEqual(
      board.map(({ label }) => label),
      ["Idea", "Doing", "No Stage"],
    );
    assert.deepStrictEqual(ids(board), [["b2"], ["a1"], ["c3"]]);

    const checks = runView(view({ groupBy: { property: "Done" } }), ROWS, DEFS, TODAY);
    assert.deepStrictEqual(ids(checks).slice(0, 2), [["b2"], ["a1", "c3"]]);
  });
});

describe(chartPoints.name, () => {
  it("adds up a number property per group, leaving out an empty unset group", () => {
    const chart = view({
      chart: { kind: "bar", value: { kind: "sum", property: "Points" } },
      groupBy: { property: "Stage" },
      layout: "chart",
    });

    assert.deepStrictEqual(
      chartPoints(chart, runView(chart, ROWS, DEFS, TODAY)).map(({ label, value }) => [
        label,
        value,
      ]),
      [
        ["Idea", 5],
        ["Doing", 3],
        ["No Stage", 1],
      ],
    );
  });
});

describe(dayOf.name, () => {
  it("names an instant's day in the device's time", () => {
    assert.strictEqual(dayOf(new Date(2026, 0, 2, 23, 59).getTime()), "2026-01-02");
  });
});
