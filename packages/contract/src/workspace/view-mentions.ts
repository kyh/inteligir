import { z } from "zod";

import { FORMULA_MAX } from "./formulas.ts";
import { renamedOption, sameName } from "./properties.ts";
import type { PropertyRename } from "./properties.ts";
import type { View, ViewField } from "./views.ts";

/**
 * What a view says about properties and its own computed columns, by name. A rename or a removal
 * has to reach every one of them, or a board groups by a property no file has any more.
 */

type Computed = View["computed"][number];

// Each string in a formula, with the prop( before it and the ) after it when it names a property
// by itself. Matching every string whole keeps the words "prop(" inside one from being read as a
// call.
const FORMULA_STRINGS =
  /(?<call>\bprop\s*\(\s*)?(?<quoted>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')(?<end>\s*\))?/gu;

/** A formula with each `prop("from")` naming `to` instead. */
const renamedInFormula = (formula: string, from: string, to: string) => {
  const renamed = formula.replaceAll(
    FORMULA_STRINGS,
    (whole, call: string | undefined, quoted: string, end: string | undefined) => {
      const name = quoted.slice(1, -1).replaceAll(/\\(?<escaped>.)/gu, "$<escaped>");

      return call !== undefined && end !== undefined && sameName(name, from)
        ? `${call}${JSON.stringify(to)}${end}`
        : whole;
    },
  );

  // Too long to save, it keeps the old name and says the property is missing.
  return renamed.length > FORMULA_MAX ? formula : renamed;
};

const withFormulasRenamed = (computed: readonly Computed[], from: string, to: string) =>
  computed.map((column) =>
    column.kind === "formula" && from !== to
      ? { ...column, formula: renamedInFormula(column.formula, from, to) }
      : column,
  );

/** The view with every field it names passed through `follow`; one it answers null for goes. */
const withFields = (view: View, follow: (on: ViewField) => ViewField | null) =>
  ({
    ...view,
    columns: view.columns?.flatMap((on) => follow(on) ?? []) ?? null,
    filter: {
      ...view.filter,
      rules: view.filter.rules.flatMap((rule) => {
        const on = follow(rule.on);

        return on === null ? [] : [{ ...rule, on }];
      }),
    },
    groupBy: view.groupBy === null ? null : follow(view.groupBy),
    sorts: view.sorts.flatMap((sort) => {
      const on = follow(sort.on);

      return on === null ? [] : [{ ...sort, on }];
    }),
  }) satisfies View;

/** A chart measuring the property `follow` answers, or counting files once it answers null. */
const withMeasure = (chart: View["chart"], follow: (name: string) => string | null) => {
  if (chart === null || chart.value.kind === "count") {
    return chart;
  }

  const property = follow(chart.value.property);

  return {
    ...chart,
    value: property === null ? { kind: "count" as const } : { ...chart.value, property },
  } satisfies View["chart"];
};

const isProperty = (on: ViewField, name: string) => "property" in on && sameName(on.property, name);

const isComputed = (on: ViewField, name: string) => "computed" in on && sameName(on.computed, name);

/** A view with one computed column saved in place of another, every mention of it following. */
export const withComputed = (view: View, saved: Computed, was: Computed | null) => {
  if (was === null) {
    return {
      ...view,
      // A view that shows everything shows its computed columns too.
      columns: view.columns === null ? null : [...view.columns, { computed: saved.name }],
      computed: [...view.computed, saved],
    } satisfies View;
  }

  return {
    ...withFields(view, (on) => (isComputed(on, was.name) ? { computed: saved.name } : on)),
    computed: withFormulasRenamed(
      view.computed.map((each) => (each === was ? saved : each)),
      was.name,
      saved.name,
    ),
  } satisfies View;
};

/** A view without one computed column, nor any mention of it. */
export const withoutComputed = (view: View, gone: Computed) =>
  ({
    ...withFields(view, (on) => (isComputed(on, gone.name) ? null : on)),
    computed: view.computed.filter((each) => each !== gone),
  }) satisfies View;

const viewRenamed = (view: View, { from, to, options }: PropertyRename) => {
  const named = (name: string) => (sameName(name, from) ? to : name);
  // A formula's prop() reads a computed column first. One of the old name is what it means already;
  // one of the new name would take its place, so the formula says its property is missing instead.
  const shadowed = view.computed.some(({ name }) => sameName(name, from) || sameName(name, to));

  const computed = view.computed.map((column) =>
    column.kind === "rollup"
      ? {
          ...column,
          property: column.property === null ? null : named(column.property),
          relation: named(column.relation),
        }
      : column,
  );

  const filter = {
    ...view.filter,
    rules: view.filter.rules.map((rule) => {
      const option = z.string().safeParse(rule.value);

      return option.success && isProperty(rule.on, from)
        ? { ...rule, value: renamedOption(options, option.data) }
        : rule;
    }),
  };

  return {
    ...withFields({ ...view, filter }, (on) => (isProperty(on, from) ? { property: to } : on)),
    chart: withMeasure(view.chart, named),
    computed: shadowed ? computed : withFormulasRenamed(computed, from, to),
    dateBy: view.dateBy === null ? null : named(view.dateBy),
  } satisfies View;
};

const viewWithoutProperty = (view: View, name: string) =>
  ({
    ...withFields(view, (on) => (isProperty(on, name) ? null : on)),
    chart: withMeasure(view.chart, (held) => (sameName(held, name) ? null : held)),
    dateBy: view.dateBy !== null && sameName(view.dateBy, name) ? null : view.dateBy,
  }) satisfies View;

/** The views after a property is renamed, and its options with it: each names it as it is now. */
export const viewsRenamed = (views: readonly View[], rename: PropertyRename) =>
  views.map((view) => viewRenamed(view, rename));

/**
 * The views after a property is deleted, none showing, testing or grouping by it. A formula or a
 * rollup over it stays, empty, for the person to rewrite.
 */
export const viewsWithoutProperty = (views: readonly View[], name: string) =>
  views.map((view) => viewWithoutProperty(view, name));
