import { z } from "zod";

import { sameJson } from "./canonical-json.ts";
import type { JsonValue } from "./canonical-json.ts";
import { propertyKeySchema } from "./workspace-item.ts";
import type { WorkspaceItemFields } from "./workspace-item.ts";

export const mergeListField = (
  current: readonly string[],
  base: readonly string[],
  value: readonly string[],
) => {
  const had = new Set(base);
  const kept = new Set(value);
  const merged = new Set(current.filter((entry) => !had.has(entry) || kept.has(entry)));

  for (const entry of value) {
    if (!had.has(entry)) {
      merged.add(entry);
    }
  }

  return [...merged];
};

export const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((entry, index) => entry === b[index]);

export const sameOptionalJson = (a: JsonValue | undefined, b: JsonValue | undefined) =>
  a === undefined || b === undefined ? a === b : sameJson(a, b);

export const propertyOpSchema = z.strictObject({
  base: z.json().optional(),
  key: propertyKeySchema,
  op: z.literal("property"),
  value: z.json().optional(),
});

export type PropertyOp = z.infer<typeof propertyOpSchema>;

export type OpVerdict = "apply" | "satisfied" | "conflict";

export const propertyAt = (fields: WorkspaceItemFields, key: string) =>
  Object.hasOwn(fields.properties, key) ? fields.properties[key] : undefined;

export const propertyVerdict = (fields: WorkspaceItemFields, op: PropertyOp) => {
  const current = propertyAt(fields, op.key);

  if (sameOptionalJson(current, op.base)) {
    return "apply" as const;
  }

  return (sameOptionalJson(current, op.value) ? "satisfied" : "conflict") satisfies OpVerdict;
};

export const landPropertyOp = (fields: WorkspaceItemFields, op: PropertyOp) =>
  ({
    ...fields,
    properties:
      op.value === undefined
        ? Object.fromEntries(Object.entries(fields.properties).filter(([name]) => name !== op.key))
        : { ...fields.properties, [op.key]: op.value },
  }) satisfies WorkspaceItemFields;

type GuardedOutcome =
  | { readonly kind: "applied"; readonly fields: WorkspaceItemFields; readonly changed: boolean }
  | { readonly kind: "conflict" };

export const applyGuarded = <Op>(
  fields: WorkspaceItemFields,
  ops: readonly Op[],
  verdictOf: (fields: WorkspaceItemFields, op: Op) => OpVerdict,
  land: (fields: WorkspaceItemFields, op: Op) => WorkspaceItemFields,
) => {
  let next = fields;
  let changed = false;

  for (const op of ops) {
    const verdict = verdictOf(next, op);

    if (verdict === "conflict") {
      return { kind: "conflict" } satisfies GuardedOutcome;
    }

    if (verdict === "apply") {
      next = land(next, op);
      changed = true;
    }
  }

  return { changed, fields: next, kind: "applied" } satisfies GuardedOutcome;
};

export const applyPropertyOps = (fields: WorkspaceItemFields, ops: readonly PropertyOp[]) =>
  applyGuarded(fields, ops, propertyVerdict, landPropertyOp);
