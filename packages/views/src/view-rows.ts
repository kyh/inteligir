import { KIND_LABELS } from "@repo/client/workspace-labels";
import type { ListedFile } from "@repo/client/workspace-queries";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { runView } from "@repo/contract/workspace/views";
import type { View, ViewField, ViewGroup, ViewRow } from "@repo/contract/workspace/views";

import { boardField, fieldKey } from "./view-fields.ts";

const viewRowOf = (file: ListedFile) =>
  ({
    id: file.id,
    kind: file.fields.kind,
    properties: file.fields.properties,
    savedAt: file.fields.savedAt,
    title: file.card.title,
    updatedAt: file.updatedAt,
    url: file.fields.url,
  }) satisfies ViewRow;

/**
 * The properties a view shows: its own columns, or when it names none every property a file in
 * it holds, in the order the workspace types them.
 */
const shownFields = (view: View, files: readonly ListedFile[], defs: readonly PropertyDef[]) => {
  if (view.columns.length > 0) {
    return view.columns;
  }

  const held = new Set(
    files.flatMap((file) => Object.keys(file.fields.properties).map((key) => key.toLowerCase())),
  );

  return [
    ...defs.flatMap((def) =>
      held.has(def.name.toLowerCase()) ? [{ property: def.name } satisfies ViewField] : [],
    ),
    ...view.computed.map(({ name }) => ({ computed: name }) satisfies ViewField),
  ];
};

export const sameField = (a: ViewField | null, b: ViewField | null) =>
  a !== null && b !== null && fieldKey(a).toLowerCase() === fieldKey(b).toLowerCase();

// A board or a chart with no grouping of its own groups by the first select or status (a chart
// by kind without one); a calendar or a timeline places each file once, ungrouped.
const groupingFor = (view: View, defs: readonly PropertyDef[]) => {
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

const KIND_NAMES: ReadonlyMap<string, string> = new Map(Object.entries(KIND_LABELS));

/** Groups by kind under the names people see ("Note", not "md"), in those names' order. */
const withKindNames = (groups: readonly ViewGroup[]) =>
  groups
    .map((group) => ({ ...group, label: KIND_NAMES.get(group.label) ?? group.label }))
    .toSorted((a, b) => a.label.localeCompare(b.label));

const groupsByKind = ({ groupBy }: Pick<View, "groupBy">) =>
  groupBy !== null && "field" in groupBy && groupBy.field === "kind";

const NO_VALUES: Readonly<Record<string, JsonValue>> = {};

/** A view's files run through its filter, sorts and groups, on the day it is drawn. */
export const viewRowsOf = ({
  view,
  files,
  related,
  defs,
  today,
  truncated,
}: {
  view: View;
  files: readonly ListedFile[];
  // The files the rows' relations point at, for their titles and rollups.
  related: readonly ListedFile[];
  defs: readonly PropertyDef[];
  today: string;
  truncated: boolean;
}) => {
  const grouping = groupingFor(view, defs);

  const run = runView(grouping, files.map(viewRowOf), defs, today, {
    related: related.map(viewRowOf),
  });

  const groups = groupsByKind(grouping) ? withKindNames(run) : run;

  const computed = new Map(
    groups.flatMap((group) =>
      group.rows.map((row) => [row.id, row.computed ?? NO_VALUES] as const),
    ),
  );

  return {
    byId: new Map(files.map((file) => [file.id, file])),
    computed,
    defs,
    fields: shownFields(view, files, defs),
    files,
    groups,
    // A file in two groups, as a multi-select puts it, still counts once.
    kept: computed.size,
    titles: new Map([...related, ...files].map((file) => [file.id, file.card.title] as const)),
    truncated,
  };
};

export type ViewRows = ReturnType<typeof viewRowsOf>;
