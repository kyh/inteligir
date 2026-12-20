import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { z } from "zod";

type Properties = WorkspaceFileFields["properties"];

/**
 * One write of a property to a file, over the value it showed: the key the file already holds
 * the name by, whatever its case, and no value to take the property off.
 */
export const propertyOp = (properties: Properties, name: string, next: JsonValue | null) => {
  const key =
    Object.keys(properties).find((held) => held.toLowerCase() === name.toLowerCase()) ?? name;

  const op: PropertyOp = { key, op: "property" };

  if (Object.hasOwn(properties, key)) {
    op.base = properties[key];
  }

  const value = z.json().safeParse(next);

  if (next !== null && value.success) {
    op.value = value.data;
  }

  return op satisfies PropertyOp;
};
