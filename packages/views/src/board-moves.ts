import type { ListedFile } from "@repo/client/workspace-queries";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import type { ViewGroup } from "@repo/contract/workspace/views";
import { z } from "zod";

import { propertyOp } from "./properties/property-op.ts";

// The types a drop between columns can set: one value per file, or a few for a multi-select.
const DROPPABLE = new Set<PropertyDef["type"]>(["select", "status", "multi_select", "checkbox"]);

export const isDroppable = (def: PropertyDef) => DROPPABLE.has(def.type);

type Column = Pick<ViewGroup, "key" | "label">;

const namesIn = (value: JsonValue | undefined) => z.array(z.string()).safeParse(value).data ?? [];

const heldOf = (file: ListedFile["fields"], name: string) =>
  Object.entries(file.properties).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];

/** The value a card takes in a column: a multi-select leaves the column it came from. */
const valueIn = (
  def: PropertyDef,
  held: JsonValue | undefined,
  from: string | null,
  to: Column,
): JsonValue => {
  if (def.type === "checkbox") {
    return to.key === "true";
  }

  if (def.type !== "multi_select") {
    return to.key === null ? null : to.label;
  }

  const kept = namesIn(held).filter((name) => {
    const key = name.toLowerCase();

    return key !== from && key !== to.key;
  });

  const next = to.key === null ? kept : [...kept, to.label];

  return next.length === 0 ? null : next;
};

/** The write that moves a file's card from one of a board's columns to another. */
export const movedCard = (
  def: PropertyDef,
  file: ListedFile["fields"],
  from: string | null,
  to: Column,
) => propertyOp(file.properties, def.name, valueIn(def, heldOf(file, def.name), from, to));

/** The property a new note starts with in a column, or null in the column of files with none. */
export const newCardIn = (def: PropertyDef, column: Column) => {
  const value = valueIn(def, undefined, null, column);

  return (value === null ? null : propertyOp({}, def.name, value)) satisfies PropertyOp | null;
};
