import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  viewsRenamed,
  viewsWithoutProperty,
  withComputed,
  withoutComputed,
} from "./view-mentions.ts";
import { viewSchema } from "./views.ts";

const VIEW = viewSchema.parse({
  chart: { kind: "bar", value: { kind: "sum", property: "points" } },
  columns: [{ property: "Points" }, { computed: "Double" }, { property: "Stage" }],
  computed: [
    { formula: `prop("Points") * 2`, kind: "formula", name: "Double" },
    { calc: "sum", kind: "rollup", name: "Spent", property: "Points", relation: "Tasks" },
  ],
  dateBy: "Due",
  filter: {
    match: "all",
    rules: [
      { on: { property: "Stage" }, op: "is", value: "Doing" },
      { on: { property: "Points" }, op: "greater_than", value: 2 },
      { on: { field: "title" }, op: "contains", value: "Doing" },
    ],
  },
  groupBy: { property: "stage" },
  id: "0190a000-0000-7000-8000-000000000001",
  layout: "table",
  name: "Work",
  sorts: [{ direction: "asc", on: { property: "POINTS" } }],
  source: { kind: "all" },
});

const renamed = (from: string, to: string, options: { from: string; to: string }[] = []) =>
  viewsRenamed([VIEW], { from, options, to })[0];

const formulaAfter = (formula: string, computed: typeof VIEW.computed = []) =>
  viewsRenamed(
    [{ ...VIEW, computed: [{ formula, kind: "formula", name: "Double" }, ...computed] }],
    { from: "Points", options: [], to: 'The "score"' },
  )[0]?.computed[0];

describe(viewsRenamed.name, () => {
  it("carries every mention of a property to its new name", () => {
    assert.partialDeepStrictEqual(renamed("Points", "Score"), {
      chart: { value: { kind: "sum", property: "Score" } },
      columns: [{ property: "Score" }, { computed: "Double" }, { property: "Stage" }],
      computed: [{ formula: `prop("Score") * 2` }, { property: "Score", relation: "Tasks" }],
      filter: { rules: [{ value: "Doing" }, { on: { property: "Score" }, value: 2 }, {}] },
      sorts: [{ on: { property: "Score" } }],
    });
    assert.strictEqual(renamed("due", "When")?.dateBy, "When");
    assert.partialDeepStrictEqual(renamed("Tasks", "Jobs"), {
      computed: [{}, { property: "Points", relation: "Jobs" }],
    });
  });

  it("carries a filter's option to its new name, on that property alone", () => {
    assert.partialDeepStrictEqual(
      renamed("Stage", "Status", [{ from: "doing", to: "Under way" }]),
      {
        filter: {
          rules: [{ on: { property: "Status" }, value: "Under way" }, {}, { value: "Doing" }],
        },
        groupBy: { property: "Status" },
      },
    );
  });

  it("renames a formula's prop() in either quotes, and no other words in it", () => {
    assert.partialDeepStrictEqual(
      formulaAfter(`prop( 'points' ) + prop("Points left") + length("prop('Points') Points")`),
      {
        formula: `prop( "The \\"score\\"" ) + prop("Points left") + length("prop('Points') Points")`,
      },
    );
  });

  it("leaves a name a formula works out from the property's words", () => {
    assert.partialDeepStrictEqual(formulaAfter(`prop("Points" + " left")`), {
      formula: `prop("Points" + " left")`,
    });
  });

  it("keeps the old name, which says it's missing, when the new one means a view's own column", () => {
    assert.partialDeepStrictEqual(
      formulaAfter(`prop("Points")`, [{ formula: "1", kind: "formula", name: 'the "Score"' }]),
      { formula: `prop("Points")` },
    );
  });

  it("leaves a formula alone when the name means one of the view's own columns", () => {
    assert.partialDeepStrictEqual(
      formulaAfter(`prop("Points")`, [{ formula: "1", kind: "formula", name: "Points" }]),
      { formula: `prop("Points")` },
    );
  });

  it("changes nothing in a view that never names the property", () => {
    assert.deepStrictEqual(renamed("Author", "Writer"), VIEW);
  });
});

describe(viewsWithoutProperty.name, () => {
  it("drops what shows, tests, sorts, groups, dates or charts by a deleted property", () => {
    const [view] = viewsWithoutProperty([VIEW], "points");

    assert.partialDeepStrictEqual(view, {
      chart: { kind: "bar", value: { kind: "count" } },
      columns: [{ computed: "Double" }, { property: "Stage" }],
      sorts: [],
    });
    assert.strictEqual(view?.filter.rules.length, 2);
    assert.deepStrictEqual(view.computed, VIEW.computed);

    assert.deepStrictEqual(
      viewsWithoutProperty([{ ...VIEW, columns: [{ property: "Points" }] }], "Points")[0]?.columns,
      [],
    );
    assert.strictEqual(viewsWithoutProperty([VIEW], "Stage")[0]?.groupBy, null);
    assert.strictEqual(viewsWithoutProperty([VIEW], "Due")[0]?.dateBy, null);
  });
});

describe("a view's computed column", () => {
  const [double] = VIEW.computed;

  it("shows once added", () => {
    const added = withComputed(VIEW, { formula: "1", kind: "formula", name: "One" }, null);

    assert.deepStrictEqual(added.columns?.at(-1), { computed: "One" });
    assert.strictEqual(added.computed.length, 3);
  });

  it("leaves a view that shows everything showing everything", () => {
    const one = { formula: "1", kind: "formula", name: "One" } as const;

    assert.strictEqual(withComputed({ ...VIEW, columns: null }, one, null).columns, null);
  });

  it("keeps every mention of it when renamed, in other formulas too", () => {
    assert.ok(double);
    const quad = { formula: `prop("Double") * 2`, kind: "formula", name: "Quad" } as const;

    const view = withComputed(
      {
        ...VIEW,
        computed: [...VIEW.computed, quad],
        groupBy: { computed: "Double" },
        sorts: [{ direction: "desc", on: { computed: "Double" } }],
      },
      { ...double, name: "Twice" },
      double,
    );

    assert.partialDeepStrictEqual(view, {
      columns: [{ property: "Points" }, { computed: "Twice" }, { property: "Stage" }],
      computed: [{ name: "Twice" }, { name: "Spent" }, { formula: `prop("Twice") * 2` }],
      groupBy: { computed: "Twice" },
      sorts: [{ on: { computed: "Twice" } }],
    });
  });

  it("takes every mention of it along when removed", () => {
    assert.ok(double);
    const view = withoutComputed({ ...VIEW, groupBy: { computed: "Double" } }, double);

    assert.deepStrictEqual(view.columns, [{ property: "Points" }, { property: "Stage" }]);
    assert.strictEqual(view.groupBy, null);
    assert.deepStrictEqual(
      view.computed.map(({ name }) => name),
      ["Spent"],
    );
  });
});
