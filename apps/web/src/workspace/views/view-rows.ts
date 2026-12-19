import type { ListedFile } from "@repo/client/workspace-queries";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { dayOf, runView } from "@repo/contract/workspace/views";
import type { View, ViewField, ViewRow } from "@repo/contract/workspace/views";
import { useQuery } from "@tanstack/react-query";

import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { useNow } from "../relative-time.ts";
import { boardField } from "./view-fields.ts";

const NO_FILES: readonly ListedFile[] = [];

const NO_DEFS: readonly PropertyDef[] = [];

const viewRowOf = (file: ListedFile) =>
  ({
    id: file.id,
    kind: file.fields.kind,
    properties: file.fields.properties,
    savedAt: file.fields.savedAt,
    title: file.card.title,
    updatedAt: file.updatedAt,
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

  return defs.flatMap((def) =>
    held.has(def.name.toLowerCase()) ? [{ property: def.name } satisfies ViewField] : [],
  );
};

const fieldName = (on: ViewField) => ("property" in on ? on.property : on.field);

export const sameField = (a: ViewField | null, b: ViewField | null) =>
  a !== null &&
  b !== null &&
  fieldName(a).toLowerCase() === fieldName(b).toLowerCase() &&
  "property" in a === "property" in b;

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

/** A view's files as the workspace reads them, run through its filter, sorts and groups. */
export const useViewRows = (view: View) => {
  const queries = useWorkspaceQueries();
  const read = useQuery(queries.viewRows(view.source));
  const defs = useQuery(queries.properties()).data?.properties ?? NO_DEFS;
  const files = read.data?.files ?? NO_FILES;
  const byId = new Map(files.map((file) => [file.id, file]));
  const grouping = groupingFor(view, defs);
  const groups = runView(grouping, files.map(viewRowOf), defs, dayOf(useNow()));

  return {
    byId,
    defs,
    fields: shownFields(view, files, defs),
    files,
    groups,
    read,
    truncated: read.data?.truncated ?? false,
  };
};

export type ViewRows = ReturnType<typeof useViewRows>;
