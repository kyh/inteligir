import { FILE_KINDS } from "@repo/contract/files/file-kind";
import { defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef, PropertyType } from "@repo/contract/workspace/properties";
import type { View, ViewField } from "@repo/contract/workspace/views";

type Rule = View["filter"]["rules"][number];

type RuleOp = Rule["op"];

type Columns = View["computed"];

const BUILT_IN_LABELS = {
  edited: "Last changed",
  kind: "Kind",
  saved: "Date saved",
  site: "Site",
  title: "Title",
} satisfies Record<Extract<ViewField, { field: string }>["field"], string>;

export const fieldLabel = (on: ViewField) => {
  if ("property" in on) {
    return on.property;
  }

  return "computed" in on ? on.computed : BUILT_IN_LABELS[on.field];
};

// A field in a <select> is one string: "field:title", "property:Status" or "computed:Score".
export const fieldKey = (on: ViewField) => {
  if ("property" in on) {
    return `property:${on.property}`;
  }

  return "computed" in on ? `computed:${on.computed}` : `field:${on.field}`;
};

export const fieldFromKey = (key: string, defs: readonly PropertyDef[], computed: Columns = []) => {
  const property = key.startsWith("property:") ? defNamed(defs, key.slice(9)) : null;

  if (property !== null) {
    return { property: property.name } satisfies ViewField;
  }

  const column = key.startsWith("computed:")
    ? computed.find(({ name }) => name.toLowerCase() === key.slice(9).toLowerCase())
    : undefined;

  if (column !== undefined) {
    return { computed: column.name } satisfies ViewField;
  }

  const builtIn = Object.keys(BUILT_IN_LABELS).find((field) => `field:${field}` === key);

  switch (builtIn) {
    case "title":
    case "kind":
    case "site":
    case "saved":
    case "edited": {
      return { field: builtIn } satisfies ViewField;
    }

    default: {
      return null;
    }
  }
};

/**
 * Every field a view can filter, sort or group by: the built-ins, each property, then the view's
 * own computed columns.
 */
export const allFields = (defs: readonly PropertyDef[], computed: Columns = []) => [
  ...(["title", "kind", "site", "saved", "edited"] as const).map(
    (field) => ({ field }) satisfies ViewField,
  ),
  ...defs.map((def) => ({ property: def.name }) satisfies ViewField),
  ...computed.map(({ name }) => ({ computed: name }) satisfies ViewField),
];

type FieldType = PropertyType | "kind" | "instant" | "computed";

export const fieldType = (on: ViewField, defs: readonly PropertyDef[]) => {
  if ("property" in on) {
    return (defNamed(defs, on.property)?.type ?? "text") satisfies FieldType;
  }

  if ("computed" in on) {
    return "computed" satisfies FieldType;
  }

  switch (on.field) {
    case "title":
    case "site": {
      return "text" satisfies FieldType;
    }

    case "kind": {
      return "kind" satisfies FieldType;
    }

    case "saved":
    case "edited": {
      return "instant" satisfies FieldType;
    }

    default: {
      throw new Error(`unexpected ${String(on.field satisfies never)}`);
    }
  }
};

const EMPTINESS = ["is_empty", "is_not_empty"] as const satisfies readonly RuleOp[];

const TEXT_OPS = [
  "is",
  "is_not",
  "contains",
  "not_contains",
  "starts_with",
  "ends_with",
  ...EMPTINESS,
] as const satisfies readonly RuleOp[];

const DATE_OPS = [
  "is",
  "before",
  "after",
  "on_or_before",
  "on_or_after",
  ...EMPTINESS,
] as const satisfies readonly RuleOp[];

const OPS_BY_TYPE = {
  checkbox: ["is"],
  // A computed column's type shows only once it runs, so it takes every test the engine reads.
  computed: [
    "is",
    "is_not",
    "contains",
    "not_contains",
    "greater_than",
    "less_than",
    "before",
    "after",
    ...EMPTINESS,
  ],
  date: DATE_OPS,
  email: TEXT_OPS,
  files: EMPTINESS,
  instant: DATE_OPS.filter((op) => !EMPTINESS.some((empty) => empty === op)),
  kind: ["is", "is_not"],
  multi_select: ["contains", "not_contains", ...EMPTINESS],
  number: ["is", "is_not", "greater_than", "less_than", ...EMPTINESS],
  phone: TEXT_OPS,
  relation: EMPTINESS,
  select: ["is", "is_not", ...EMPTINESS],
  status: ["is", "is_not", ...EMPTINESS],
  text: TEXT_OPS,
  url: TEXT_OPS,
} satisfies Record<FieldType, readonly RuleOp[]>;

export const opsFor = (type: FieldType) => OPS_BY_TYPE[type];

export const OP_LABELS = {
  after: "is after",
  before: "is before",
  contains: "contains",
  ends_with: "ends with",
  greater_than: "is more than",
  is: "is",
  is_empty: "is empty",
  is_not: "is not",
  is_not_empty: "is not empty",
  less_than: "is less than",
  not_contains: "doesn't contain",
  on_or_after: "is on or after",
  on_or_before: "is on or before",
  starts_with: "starts with",
} satisfies Record<RuleOp, string>;

export const RELATIVE_DAY_LABELS = {
  one_month_ago: "One month ago",
  one_month_from_now: "One month from now",
  one_week_ago: "One week ago",
  one_week_from_now: "One week from now",
  one_year_ago: "One year ago",
  today: "Today",
  tomorrow: "Tomorrow",
  yesterday: "Yesterday",
} as const;

/** A fresh rule on a field: its type's first test, with a value that test can read. */
export const ruleOn = (on: ViewField, defs: readonly PropertyDef[]) => {
  const type = fieldType(on, defs);
  const [op = "is_not_empty"] = opsFor(type);

  if (type === "checkbox") {
    return { on, op, value: true } satisfies Rule;
  }

  if (type === "date" || type === "instant") {
    return { on, op, value: "today" } satisfies Rule;
  }

  // A kind has no blank to start from: the picker shows the first, so the rule names it.
  return { on, op, value: type === "kind" ? FILE_KINDS[0] : "" } satisfies Rule;
};

/** Fields a board or a list can group by: one value, or a few, per file. */
export const groupableFields = (defs: readonly PropertyDef[], computed: Columns = []) =>
  allFields(defs, computed).filter((on) => {
    const type = fieldType(on, defs);

    return type !== "files" && type !== "relation" && !("field" in on && on.field === "title");
  });

/** The field a board groups by when its view names none: its first select or status. */
export const boardField = (view: View, defs: readonly PropertyDef[]) => {
  if (view.groupBy !== null) {
    return view.groupBy;
  }

  const first = defs.find((def) => def.type === "status" || def.type === "select");

  return first === undefined ? null : ({ property: first.name } satisfies ViewField);
};
