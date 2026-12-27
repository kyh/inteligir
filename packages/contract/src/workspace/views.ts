import { z } from "zod";

import { FILE_FIELD_CAPS } from "../files/file-field-caps.ts";
import type { JsonValue } from "./canonical-json.ts";
import { ROLLUP_CALCS, computeRows } from "./computed.ts";
import { FORMULA_MAX } from "./formulas.ts";
import { onSite, siteKeyOf, siteOf } from "./site.ts";
import { coerceValue, defNamed } from "./properties.ts";
import type { PropertyDef } from "./properties.ts";
import { propertyKeySchema } from "./workspace-file.ts";

/**
 * A view is a saved way of looking at files (docs/adr/0009): a folder's files, or every file for
 * a smart folder, filtered, sorted and grouped, drawn as a table, board, list, gallery, calendar,
 * timeline or chart. Views compute here, on the device, over the rows the workspace sends.
 */

const VIEW_LAYOUTS = [
  "table",
  "board",
  "list",
  "gallery",
  "calendar",
  "timeline",
  "chart",
] as const;

const BUILT_INS = ["title", "kind", "site", "saved", "edited"] as const;

const viewFieldSchema = z.union([
  z.strictObject({ property: propertyKeySchema }),
  z.strictObject({ field: z.enum(BUILT_INS) }),
  // One of the view's own computed columns, by name.
  z.strictObject({ computed: propertyKeySchema }),
]);

const computedSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    formula: z.string().max(FORMULA_MAX),
    kind: z.literal("formula"),
    name: propertyKeySchema,
  }),
  z.strictObject({
    calc: z.enum(ROLLUP_CALCS),
    kind: z.literal("rollup"),
    name: propertyKeySchema,
    // Null rolls up the related files' titles.
    property: propertyKeySchema.nullable(),
    relation: propertyKeySchema,
  }),
]);

const COMPUTED_MAX = 50;

export type ViewField = z.infer<typeof viewFieldSchema>;

const RULE_OPS = [
  "is",
  "is_not",
  "contains",
  "not_contains",
  "starts_with",
  "ends_with",
  "greater_than",
  "less_than",
  "before",
  "after",
  "on_or_before",
  "on_or_after",
  "is_empty",
  "is_not_empty",
] as const;

type RuleOp = (typeof RULE_OPS)[number];

// A date rule may name a day or one relative to today.
const RELATIVE_DAYS = {
  one_month_ago: -30,
  one_month_from_now: 30,
  one_week_ago: -7,
  one_week_from_now: 7,
  one_year_ago: -365,
  today: 0,
  tomorrow: 1,
  yesterday: -1,
} as const;

const ruleSchema = z.strictObject({
  on: viewFieldSchema,
  op: z.enum(RULE_OPS),
  value: z.union([z.string().max(FILE_FIELD_CAPS.line), z.number(), z.boolean()]).optional(),
});

type Rule = z.infer<typeof ruleSchema>;

const filterSchema = z.strictObject({
  match: z.enum(["all", "any"]),
  rules: z.array(ruleSchema).max(50),
});

const sortSchema = z.strictObject({ direction: z.enum(["asc", "desc"]), on: viewFieldSchema });

type Sort = z.infer<typeof sortSchema>;

const chartSchema = z.strictObject({
  kind: z.enum(["bar", "line", "donut"]),
  value: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("count") }),
    z.strictObject({ kind: z.enum(["sum", "average"]), property: propertyKeySchema }),
  ]),
});

export const viewSourceSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("all") }),
  z.strictObject({ folderId: z.uuid(), kind: z.literal("folder") }),
]);

export type ViewSource = z.infer<typeof viewSourceSchema>;

export const viewSchema = z.strictObject({
  chart: chartSchema.nullable().default(null),
  computed: z
    .array(computedSchema)
    .max(COMPUTED_MAX)
    .refine(
      (columns) => new Set(columns.map(({ name }) => name.toLowerCase())).size === columns.length,
      { error: "names a computed column twice" },
    )
    .default([]),
  // Which properties show, in order; null shows every property the view's files hold.
  columns: z.array(viewFieldSchema).max(100).nullable().default(null),
  // The date property a calendar or timeline places files by.
  dateBy: propertyKeySchema.nullable().default(null),
  filter: filterSchema.default({ match: "all", rules: [] }),
  groupBy: viewFieldSchema.nullable().default(null),
  id: z.uuid(),
  layout: z.enum(VIEW_LAYOUTS),
  name: z.string().trim().min(1).max(FILE_FIELD_CAPS.line),
  sorts: z.array(sortSchema).max(10).default([]),
  source: viewSourceSchema,
});

export type View = z.infer<typeof viewSchema>;

const VIEWS_MAX = 500;

// The most files one view looks over; past this the workspace says the rows were cut short.
export const VIEW_ROWS_MAX = 10_000;

export const viewsSchema = z.array(viewSchema).max(VIEWS_MAX);

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

const byName = (a: View, b: View) =>
  collator.compare(a.name, b.name) || collator.compare(a.id, b.id);

/** The views with one saved in place of its old self, or null past how many a workspace keeps. */
export const viewsWith = (views: readonly View[], view: View) => {
  const kept = views.filter(({ id }) => id !== view.id);

  return kept.length >= VIEWS_MAX ? null : [...kept, view].toSorted(byName);
};

export const viewsWithout = (views: readonly View[], id: string) =>
  views.filter((view) => view.id !== id);

/** A folder's views, its tabs; and smart folders, the views over every file. */
export const viewsOf = (views: readonly View[], source: ViewSource) =>
  views.filter((view) =>
    source.kind === "all"
      ? view.source.kind === "all"
      : view.source.kind === "folder" && view.source.folderId === source.folderId,
  );

export interface ViewRow {
  readonly id: string;
  readonly title: string;
  readonly kind: string;
  // A saved page's address, for its site; null on every other kind.
  readonly url: string | null;
  readonly savedAt: number;
  readonly updatedAt: number;
  readonly properties: Readonly<Record<string, JsonValue>>;
  // The view's computed columns, filled in by runView before it filters.
  readonly computed?: Readonly<Record<string, JsonValue>>;
}

const asNumber = (value: JsonValue | undefined) => z.number().safeParse(value).data ?? null;

const asBoolean = (value: JsonValue | undefined) => z.boolean().safeParse(value).data ?? null;

const asString = (value: JsonValue | undefined) => z.string().safeParse(value).data ?? null;

const scalar = z.union([z.string(), z.number(), z.boolean()]);

const scalarsOf = (value: JsonValue) => {
  const many = z.array(scalar).safeParse(value);

  if (many.success) {
    return many.data.map(String);
  }

  const one = scalar.safeParse(value);

  return one.success ? [String(one.data)] : [];
};

const isEmpty = (value: JsonValue | undefined) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

const propertyOf = (row: ViewRow, name: string) => {
  const key = Object.keys(row.properties).find((held) => held.toLowerCase() === name.toLowerCase());

  return key === undefined ? null : (row.properties[key] ?? null);
};

/** A day as YYYY-MM-DD in the device's own time. */
export const dayOf = (ms: number) => {
  const at = new Date(ms);

  return [at.getFullYear(), at.getMonth() + 1, at.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0"))
    .join("-");
};

const shiftedDay = (day: string, days: number) => {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);

  return dayOf(new Date(year, month - 1, date + days).getTime());
};

const dateStart = z.object({ start: z.string() });

/** The day a value falls on: a date property's start, or a built-in instant. */
const dayIn = (value: JsonValue) => {
  const instant = asNumber(value);

  if (instant !== null) {
    return dayOf(instant);
  }

  const date = dateStart.safeParse(value);

  return date.success ? date.data.start.slice(0, 10) : null;
};

const computedOf = (row: ViewRow, name: string) => {
  const held = row.computed ?? {};
  const key = Object.keys(held).find((each) => each.toLowerCase() === name.toLowerCase());

  return key === undefined ? null : (held[key] ?? null);
};

const valueAt = (row: ViewRow, on: ViewField) => {
  if ("property" in on) {
    return propertyOf(row, on.property);
  }

  if ("computed" in on) {
    return computedOf(row, on.computed);
  }

  switch (on.field) {
    case "title": {
      return row.title;
    }

    case "kind": {
      return row.kind;
    }

    case "site": {
      return siteOf(row.url);
    }

    case "saved": {
      return row.savedAt;
    }

    case "edited": {
      return row.updatedAt;
    }

    default: {
      throw new Error(`unexpected ${String(on.field satisfies never)}`);
    }
  }
};

const ruleDay = (value: Rule["value"], today: string) => {
  const word = asString(value);

  if (word === null) {
    return null;
  }

  const relative = Object.entries(RELATIVE_DAYS).find(([named]) => named === word);

  return relative === undefined ? word.slice(0, 10) : shiftedDay(today, relative[1]);
};

const textsOf = (value: JsonValue) => scalarsOf(value).map((text) => text.toLowerCase());

const compareDays = (op: RuleOp, held: string, wanted: string) => {
  switch (op) {
    case "is": {
      return held === wanted;
    }

    case "is_not": {
      return held !== wanted;
    }

    case "before": {
      return held < wanted;
    }

    case "after": {
      return held > wanted;
    }

    case "on_or_before": {
      return held <= wanted;
    }

    case "on_or_after": {
      return held >= wanted;
    }

    default: {
      return false;
    }
  }
};

const compareNumbers = (op: RuleOp, held: number, wanted: number) => {
  switch (op) {
    case "is": {
      return held === wanted;
    }

    case "is_not": {
      return held !== wanted;
    }

    case "greater_than": {
      return held > wanted;
    }

    case "less_than": {
      return held < wanted;
    }

    default: {
      return false;
    }
  }
};

const compareTexts = (op: RuleOp, held: readonly string[], wanted: string) => {
  switch (op) {
    case "is": {
      return held.length === 1 && held[0] === wanted;
    }

    case "is_not": {
      return !(held.length === 1 && held[0] === wanted);
    }

    case "contains": {
      return held.some((text) => text.includes(wanted));
    }

    case "not_contains": {
      return !held.some((text) => text.includes(wanted));
    }

    case "starts_with": {
      return held.some((text) => text.startsWith(wanted));
    }

    case "ends_with": {
      return held.some((text) => text.endsWith(wanted));
    }

    default: {
      return false;
    }
  }
};

const typeIn = (on: ViewField, defs: readonly PropertyDef[]) =>
  "property" in on ? (defNamed(defs, on.property)?.type ?? null) : null;

const CONTAINS_OPS = new Set<RuleOp>(["contains", "not_contains"]);

const NUMBER_OPS = new Set<RuleOp>(["is", "is_not", "greater_than", "less_than"]);

const isDateField = (on: ViewField, defs: readonly PropertyDef[], value: JsonValue) => {
  if ("property" in on) {
    return typeIn(on, defs) === "date";
  }

  return "computed" in on
    ? dateStart.safeParse(value).success
    : on.field === "saved" || on.field === "edited";
};

// A site holds its subdomains, as it does in a search.
const matchesSite = (rule: Rule, url: string | null) => {
  const site = siteKeyOf(asString(rule.value) ?? "");
  const held = site !== null && onSite(url, site);

  return rule.op === "is" ? held : !held;
};

const matchesValue = (
  rule: Rule & { readonly value: NonNullable<Rule["value"]> },
  value: JsonValue,
  defs: readonly PropertyDef[],
  today: string,
) => {
  if (isDateField(rule.on, defs, value)) {
    const held = dayIn(value);
    const wanted = ruleDay(rule.value, today);

    return held !== null && wanted !== null && compareDays(rule.op, held, wanted);
  }

  if (asBoolean(value) !== null || asBoolean(rule.value) !== null) {
    const wanted = rule.value === true || rule.value === "true";
    const held = value === true;

    return rule.op === "is_not" ? held !== wanted : rule.op === "is" && held === wanted;
  }

  const number = asNumber(value);
  // A computed column's rule is typed as text, since its type shows only once it runs.
  const wantedNumber = asNumber(coerceValue("number", rule.value));

  if (number !== null && wantedNumber !== null && NUMBER_OPS.has(rule.op)) {
    return compareNumbers(rule.op, number, wantedNumber);
  }

  const held = textsOf(value);
  const wanted = scalarsOf(rule.value).join("").toLowerCase();

  // A multi-select holds an option or doesn't: "Art" isn't part of "Party".
  if (typeIn(rule.on, defs) === "multi_select" && CONTAINS_OPS.has(rule.op)) {
    return held.includes(wanted) === (rule.op === "contains");
  }

  return compareTexts(rule.op, held, wanted);
};

const matchesRule = (rule: Rule, row: ViewRow, defs: readonly PropertyDef[], today: string) => {
  const value = valueAt(row, rule.on);

  if (rule.op === "is_empty") {
    return isEmpty(value);
  }

  if (rule.op === "is_not_empty") {
    return !isEmpty(value);
  }

  // A rule still being written, with nothing to test against yet, keeps every file.
  if (rule.value === undefined || rule.value === "") {
    return true;
  }

  const { on, op } = rule;

  if ("field" in on && on.field === "site" && (op === "is" || op === "is_not")) {
    return matchesSite(rule, row.url);
  }

  return matchesValue({ ...rule, value: rule.value }, value, defs, today);
};

const matchesFilter = (view: View, row: ViewRow, defs: readonly PropertyDef[], today: string) => {
  const { match, rules } = view.filter;

  if (rules.length === 0) {
    return true;
  }

  return match === "all"
    ? rules.every((rule) => matchesRule(rule, row, defs, today))
    : rules.some((rule) => matchesRule(rule, row, defs, today));
};

const optionOrder = (def: PropertyDef | null) =>
  def !== null && "options" in def ? def.options.map(({ name }) => name.toLowerCase()) : null;

// A value's place in a sort: options in their own order, dates by day and time, empty values last.
const sortKey = (row: ViewRow, on: ViewField, defs: readonly PropertyDef[]) => {
  const value = valueAt(row, on);

  // A box nobody ticked is unchecked, not empty.
  if (typeIn(on, defs) === "checkbox") {
    return Number(value === true);
  }

  if (isEmpty(value)) {
    return null;
  }

  const order = "property" in on ? optionOrder(defNamed(defs, on.property)) : null;
  const [first = ""] = textsOf(value);

  if (order !== null) {
    const at = order.indexOf(first);

    return at === -1 ? order.length : at;
  }

  const number = asNumber(value) ?? asBoolean(value);

  if (number !== null) {
    return Number(number);
  }

  return dateStart.safeParse(value).data?.start ?? textsOf(value).join(", ");
};

const compareKeys = (a: string | number | null, b: string | number | null) => {
  if (a === null || b === null) {
    if (a === b) {
      return 0;
    }

    return a === null ? 1 : -1;
  }

  const na = asNumber(a);
  const nb = asNumber(b);

  return na !== null && nb !== null ? na - nb : collator.compare(String(a), String(b));
};

const sortRows = (rows: readonly ViewRow[], sorts: readonly Sort[], defs: readonly PropertyDef[]) =>
  sorts.length === 0
    ? [...rows]
    : rows.toSorted((a, b) => {
        for (const { direction, on } of sorts) {
          const ka = sortKey(a, on, defs);
          const kb = sortKey(b, on, defs);
          const order = compareKeys(ka, kb);

          if (order !== 0) {
            return direction === "desc" && ka !== null && kb !== null ? -order : order;
          }
        }

        return 0;
      });

export interface ViewGroup {
  // Null for files with no value, and for a view's one group when nothing groups it.
  readonly key: string | null;
  readonly label: string;
  readonly color: string | null;
  readonly rows: readonly ViewRow[];
}

const nameOf = (on: ViewField) => {
  if ("property" in on) {
    return on.property;
  }

  return "computed" in on ? on.computed : on.field;
};

const groupKeysOf = (row: ViewRow, on: ViewField, defs: readonly PropertyDef[]) => {
  const value = valueAt(row, on);

  if (isEmpty(value)) {
    return [null];
  }

  const day = isDateField(on, defs, value) ? dayIn(value) : null;

  return day === null ? scalarsOf(value) : [day.slice(0, 7)];
};

// Every file has a kind and its times, and a box nobody ticked counts as unchecked.
const canBeUnset = (on: ViewField, defs: readonly PropertyDef[]) =>
  "field" in on ? on.field === "title" || on.field === "site" : typeIn(on, defs) !== "checkbox";

const inLabelOrder = (groups: readonly ViewGroup[]) => {
  const numbers = groups.every(
    ({ label }) => label.trim() !== "" && Number.isFinite(Number(label)),
  );

  return groups.toSorted((a, b) =>
    numbers ? Number(a.label) - Number(b.label) : collator.compare(a.label, b.label),
  );
};

const groupRows = (rows: readonly ViewRow[], on: ViewField, defs: readonly PropertyDef[]) => {
  const def = "property" in on ? defNamed(defs, on.property) : null;
  const groups = new Map<string | null, { label: string; color: string | null; rows: ViewRow[] }>();

  if (def !== null && "options" in def) {
    for (const option of def.options) {
      groups.set(option.name.toLowerCase(), { color: option.color, label: option.name, rows: [] });
    }
  }

  if (def?.type === "checkbox") {
    groups.set("true", { color: null, label: "Checked", rows: [] });
    groups.set("false", { color: null, label: "Unchecked", rows: [] });
  }

  const loose: ViewRow[] = [];

  for (const row of rows) {
    for (const raw of groupKeysOf(row, on, defs)) {
      const key = raw === null && def?.type === "checkbox" ? "false" : raw;

      if (key === null) {
        loose.push(row);
      } else {
        const held = groups.get(key.toLowerCase());

        if (held === undefined) {
          groups.set(key.toLowerCase(), { color: null, label: key, rows: [row] });
        } else {
          held.rows.push(row);
        }
      }
    }
  }

  const named = [...groups].map(([key, group]) => ({ key, ...group }) satisfies ViewGroup);

  const ordered = def !== null && "options" in def ? named : inLabelOrder(named);

  if (!canBeUnset(on, defs)) {
    return ordered;
  }

  return [
    ...ordered,
    { color: null, key: null, label: `No ${nameOf(on)}`, rows: loose } satisfies ViewGroup,
  ];
};

const withComputed = (
  view: View,
  rows: readonly ViewRow[],
  defs: readonly PropertyDef[],
  related: readonly ViewRow[],
  now: number,
) => {
  if (view.computed.length === 0) {
    return rows;
  }

  const values = computeRows({
    computed: view.computed,
    defs,
    now,
    related: new Map([...related, ...rows].map((row) => [row.id, row])),
    rows,
  });

  return rows.map((row) => ({ ...row, computed: values.get(row.id) ?? {} }) satisfies ViewRow);
};

/** The field a board groups by when its view names none: its first select or status. */
export const boardField = (view: View, defs: readonly PropertyDef[]) => {
  if (view.groupBy !== null) {
    return view.groupBy;
  }

  const first = defs.find((def) => def.type === "status" || def.type === "select");

  return first === undefined ? null : ({ property: first.name } satisfies ViewField);
};

// A board or a chart with no grouping of its own groups by the first select or status (a chart
// by kind without one); a calendar or a timeline places each file once, ungrouped.
export const viewGrouping = (view: View, defs: readonly PropertyDef[]) => {
  switch (view.layout) {
    case "board": {
      return { ...view, groupBy: boardField(view, defs) };
    }

    case "chart": {
      return { ...view, groupBy: boardField(view, defs) ?? { field: "kind" } };
    }

    case "calendar":
    case "timeline": {
      return { ...view, groupBy: null };
    }

    case "table":
    case "list":
    case "gallery": {
      return view;
    }

    default: {
      throw new Error(`unexpected ${String(view.layout satisfies never)}`);
    }
  }
};

/** A view over rows: those its filter keeps, sorted, in its groups (one when nothing groups). */
export const runView = (
  view: View,
  shown: readonly ViewRow[],
  defs: readonly PropertyDef[],
  today: string,
  // The files the rows' relations point at, for rollups and formulas, and the time formulas
  // read as now.
  { related = [], now = Date.now() }: { related?: readonly ViewRow[]; now?: number } = {},
) => {
  const rows = withComputed(view, shown, defs, related, now);

  const kept = sortRows(
    rows.filter((row) => matchesFilter(view, row, defs, today)),
    view.sorts,
    defs,
  );

  if (view.groupBy === null) {
    return [{ color: null, key: null, label: "", rows: kept } satisfies ViewGroup];
  }

  return groupRows(kept, view.groupBy, defs);
};

const numberIn = (row: ViewRow, property: string) => asNumber(propertyOf(row, property));

const pointOf = (view: View, group: ViewGroup) => {
  const { value } = view.chart ?? { value: { kind: "count" } };

  if (value.kind === "count") {
    return { color: group.color, label: group.label, value: group.rows.length };
  }

  const numbers = group.rows.flatMap((row) => numberIn(row, value.property) ?? []);

  // Files with no number have no average, which isn't an average of zero.
  if (value.kind === "average" && numbers.length === 0) {
    return null;
  }

  const sum = numbers.reduce((total, each) => total + each, 0);

  return {
    color: group.color,
    label: group.label,
    value: value.kind === "sum" ? sum : sum / numbers.length,
  };
};

/** A chart's points: one per group, counting its files or adding up a number property. */
export const chartPoints = (view: View, groups: readonly ViewGroup[]) =>
  groups.flatMap((group) =>
    group.key === null && group.rows.length === 0 ? [] : (pointOf(view, group) ?? []),
  );

/** A new view: every file of its source as a table, named for its layout. */
export const blankView = (id: string, source: ViewSource) =>
  ({
    chart: null,
    columns: null,
    computed: [],
    dateBy: null,
    filter: { match: "all", rules: [] },
    groupBy: null,
    id,
    layout: "table",
    name: "Table",
    sorts: [],
    source,
  }) satisfies View;
