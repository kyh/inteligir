import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newDef, withOptionsOf } from "./properties.ts";
import { boardField, chartPoints, dayOf, runView, viewGrouping, viewSchema } from "./views.ts";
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

const labels = (groups: readonly ViewGroup[]) => groups.map(({ label }) => label);

const ruled = (rule: View["filter"]["rules"][number], extra: Partial<View> = {}) =>
  view({ filter: { match: "all", rules: [rule] }, ...extra });

describe("a view's groups", () => {
  it("groups by a number's value, smallest first", () => {
    const rows = [1.5, 10, -5, 1.25, -1, 10].map((points, index) =>
      rowOf(`r${String(index)}`, { Points: points }),
    );

    const groups = runView(view({ groupBy: { property: "Points" } }), rows, DEFS, TODAY);

    assert.deepStrictEqual(labels(groups), ["-5", "-1", "1.25", "1.5", "10", "No Points"]);
    assert.deepStrictEqual(ids(groups)[4], ["r1", "r5"]);
  });

  it("groups dates and save times by month", () => {
    const groups = runView(view({ groupBy: { property: "Due" } }), ROWS, DEFS, TODAY);
    assert.deepStrictEqual(labels(groups), ["2026-12", "No Due"]);

    const saved = runView(view({ groupBy: { field: "saved" } }), ROWS, DEFS, TODAY);
    assert.deepStrictEqual(labels(saved), ["2026-12"]);
  });

  it("puts a file under each option it holds, and has no unset group where nothing can be unset", () => {
    const tags = withOptionsOf(newDef("Tags", "multi_select"), ["Art", "Party"]);
    const rows = [rowOf("a1", { Tags: ["Party", "Art"] }), rowOf("b2", { Tags: ["Art"] })];
    const groups = runView(view({ groupBy: { property: "Tags" } }), rows, [tags], TODAY);
    assert.deepStrictEqual(ids(groups), [["a1", "b2"], ["a1"], []]);

    const checks = runView(view({ groupBy: { property: "Done" } }), ROWS, DEFS, TODAY);
    assert.deepStrictEqual(labels(checks), ["Checked", "Unchecked"]);

    const kinds = runView(view({ groupBy: { field: "kind" } }), ROWS, DEFS, TODAY);
    assert.deepStrictEqual(labels(kinds), ["md"]);
  });
});

describe("a view's rules", () => {
  it("tests a multi-select for the whole option, not for part of another's name", () => {
    const tags = withOptionsOf(newDef("Tags", "multi_select"), ["Art", "Party"]);
    const rows = [rowOf("a1", { Tags: ["Party"] }), rowOf("b2", { Tags: ["art"] })];
    const on = { property: "Tags" };

    assert.deepStrictEqual(
      ids(runView(ruled({ on, op: "contains", value: "Art" }), rows, [tags], TODAY)),
      [["b2"]],
    );
    assert.deepStrictEqual(
      ids(runView(ruled({ on, op: "not_contains", value: "Art" }), rows, [tags], TODAY)),
      [["a1"]],
    );
  });

  it("compares a computed number with a number typed as text", () => {
    const doubled = {
      computed: [{ formula: 'prop("Points") * 2', kind: "formula", name: "Double" } as const],
    };

    const on = { computed: "Double" };

    const kept = (rule: Omit<View["filter"]["rules"][number], "on">) =>
      ids(runView(ruled({ on, ...rule }, doubled), ROWS, DEFS, TODAY));

    assert.deepStrictEqual(kept({ op: "greater_than", value: "5" }), [["a1", "b2"]]);
    assert.deepStrictEqual(kept({ op: "less_than", value: "5" }), [["c3"]]);
    assert.deepStrictEqual(kept({ op: "is", value: "6.0" }), [["a1"]]);
    assert.deepStrictEqual(kept({ op: "contains", value: "1" }), [["b2"]]);
  });

  it("reads a box nobody ticked as unchecked", () => {
    const on = { property: "Done" };
    assert.deepStrictEqual(ids(runView(ruled({ on, op: "is", value: false }), ROWS, DEFS, TODAY)), [
      ["a1", "c3"],
    ]);
  });
});

const sorted = (property: string, rows: readonly ViewRow[]) =>
  ids(runView(view({ sorts: [{ direction: "asc", on: { property } }] }), rows, DEFS, TODAY)).flat();

const dueAt = (id: string, start: string) => rowOf(id, { Due: { end: null, start } });

describe("a view's sorts", () => {
  it("orders two times on one day", () => {
    assert.deepStrictEqual(
      sorted("Due", [
        dueAt("a1", "2026-12-20T14:00"),
        dueAt("b2", "2026-12-20T09:30"),
        dueAt("c3", "2026-12-20"),
      ]),
      ["c3", "b2", "a1"],
    );
  });

  it("sorts a box nobody ticked with the unchecked ones", () => {
    assert.deepStrictEqual(
      sorted("Done", [rowOf("a1", { Done: true }), rowOf("b2", {}), rowOf("c3", { Done: false })]),
      ["b2", "c3", "a1"],
    );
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

  it("averages the files that have a number, leaving out a group with none", () => {
    const chart = view({
      chart: { kind: "bar", value: { kind: "average", property: "Points" } },
      groupBy: { property: "Stage" },
      layout: "chart",
    });

    const rows = [
      rowOf("a1", { Points: 3, Stage: "Doing" }),
      rowOf("b2", { Points: 0, Stage: "Doing" }),
      rowOf("c3", { Stage: "Doing" }),
      rowOf("d4", {}),
    ];

    assert.deepStrictEqual(
      chartPoints(chart, runView(chart, rows, DEFS, TODAY)).map(({ label, value }) => [
        label,
        value,
      ]),
      [["Doing", 1.5]],
    );
  });
});

describe(dayOf.name, () => {
  it("names an instant's day in the device's time", () => {
    assert.strictEqual(dayOf(new Date(2026, 0, 2, 23, 59).getTime()), "2026-01-02");
  });
});

describe(boardField.name, () => {
  it("is what the view groups by, or its first select or status", () => {
    assert.deepStrictEqual(boardField(view({}), DEFS), { property: "Stage" });
    assert.deepStrictEqual(boardField(view({ groupBy: { field: "kind" } }), DEFS), {
      field: "kind",
    });
    assert.strictEqual(boardField(view({}), [newDef("Due", "date")]), null);
  });
});

const grouped = (extra: Partial<View>, defs = DEFS) => viewGrouping(view(extra), defs).groupBy;

describe(viewGrouping.name, () => {
  it("groups a board and a chart that name no field, and never a calendar", () => {
    assert.deepStrictEqual(grouped({ layout: "board" }), { property: "Stage" });
    assert.deepStrictEqual(grouped({ layout: "chart" }, []), { field: "kind" });
    assert.strictEqual(grouped({ groupBy: { field: "kind" }, layout: "calendar" }), null);
    assert.strictEqual(grouped({ layout: "table" }), null);
  });
});
