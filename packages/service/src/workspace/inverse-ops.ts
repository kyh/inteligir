import { sameJson } from "@repo/contract/workspace/canonical-json";
import {
  applyGuarded,
  landPropertyOp,
  mergeListField,
  propertyAt,
  propertyOpSchema,
  propertyVerdict,
  sameList,
  sameOptionalJson,
} from "@repo/contract/workspace/field-ops";
import type { OpVerdict } from "@repo/contract/workspace/field-ops";
import { workspaceFileFieldsSchema } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { z } from "zod";

type ScalarField = Exclude<keyof WorkspaceFileFields, "aliases" | "properties">;

const isScalarField = (field: keyof WorkspaceFileFields): field is ScalarField =>
  field !== "aliases" && field !== "properties";

export const SCALAR_FIELDS = workspaceFileFieldsSchema.keyof().options.filter(isScalarField);

const FIELDS = workspaceFileFieldsSchema.shape;

const setOf = <F extends ScalarField>(field: F) =>
  z.strictObject({
    base: FIELDS[field],
    field: z.literal(field),
    op: z.literal("set"),
    value: FIELDS[field],
  });

const setOpSchema = z.discriminatedUnion("field", [
  setOf("author"),
  setOf("coverSha"),
  setOf("deletedAt"),
  setOf("description"),
  setOf("parentId"),
  setOf("kind"),
  setOf("lang"),
  setOf("list"),
  setOf("originalName"),
  setOf("originalSha"),
  setOf("ownerId"),
  setOf("pinnedAt"),
  setOf("published"),
  setOf("reading"),
  setOf("savedAt"),
  setOf("site"),
  setOf("title"),
  setOf("url"),
]);

const aliasesOpSchema = z.strictObject({
  base: FIELDS.aliases,
  op: z.literal("aliases"),
  value: FIELDS.aliases,
});

export const inverseOpSchema = z.discriminatedUnion("op", [
  setOpSchema,
  aliasesOpSchema,
  propertyOpSchema,
]);

export type InverseOp = z.infer<typeof inverseOpSchema>;

type SetOp<F extends ScalarField> = {
  [P in F]: { base: WorkspaceFileFields[P]; field: P; op: "set"; value: WorkspaceFileFields[P] };
}[F];

const setOp: <F extends ScalarField>(
  field: F,
  from: WorkspaceFileFields,
  to: WorkspaceFileFields,
) => SetOp<F> = <F extends ScalarField>(
  field: F,
  from: WorkspaceFileFields,
  to: WorkspaceFileFields,
) => ({ base: from[field], field, op: "set", value: to[field] }) satisfies SetOp<F>;

const verdictOf = (fields: WorkspaceFileFields, op: InverseOp) => {
  switch (op.op) {
    case "set": {
      const current = fields[op.field];

      if (sameJson(current, op.base)) {
        return "apply" as const;
      }

      return (sameJson(current, op.value) ? "satisfied" : "conflict") satisfies OpVerdict;
    }

    case "aliases": {
      const current = fields.aliases;

      return (
        sameList(mergeListField(current, op.base, op.value), current) ? "satisfied" : "apply"
      ) satisfies OpVerdict;
    }

    case "property": {
      return propertyVerdict(fields, op);
    }

    default: {
      throw new Error(`unexpected ${String(op satisfies never)}`);
    }
  }
};

const withField = <F extends ScalarField>(
  fields: WorkspaceFileFields,
  field: F,
  value: WorkspaceFileFields[F],
) => ({ ...fields, [field]: value }) satisfies WorkspaceFileFields;

const landOp = (fields: WorkspaceFileFields, op: InverseOp) => {
  switch (op.op) {
    case "set": {
      return withField(fields, op.field, op.value);
    }

    case "aliases": {
      return {
        ...fields,
        aliases: mergeListField(fields.aliases, op.base, op.value),
      } satisfies WorkspaceFileFields;
    }

    case "property": {
      return landPropertyOp(fields, op);
    }

    default: {
      throw new Error(`unexpected ${String(op satisfies never)}`);
    }
  }
};

export const applyInverse = (fields: WorkspaceFileFields, ops: readonly InverseOp[]) =>
  applyGuarded(fields, ops, verdictOf, landOp);

const slotOf = (op: InverseOp) => {
  switch (op.op) {
    case "set": {
      return op.field;
    }

    case "property": {
      return `property:${op.key}`;
    }

    case "aliases": {
      return op.op;
    }

    default: {
      throw new Error(`unexpected ${String(op satisfies never)}`);
    }
  }
};

const opsBetween = (from: WorkspaceFileFields, to: WorkspaceFileFields) => {
  const ops: InverseOp[] = [];

  for (const field of SCALAR_FIELDS) {
    if (!sameJson(from[field], to[field])) {
      ops.push(setOp(field, from, to));
    }
  }

  if (!sameList(from.aliases, to.aliases)) {
    ops.push({ base: from.aliases, op: "aliases", value: to.aliases });
  }

  for (const key of new Set([...Object.keys(from.properties), ...Object.keys(to.properties)])) {
    const [base, value] = [propertyAt(from, key), propertyAt(to, key)];

    if (!sameOptionalJson(base, value)) {
      ops.push({ base, key, op: "property", value });
    }
  }

  return ops;
};

export const composeInverse = (
  inverse: readonly InverseOp[],
  before: WorkspaceFileFields,
  after: WorkspaceFileFields,
) => {
  const landed = new Set(opsBetween(before, after).map(slotOf));
  let target = before;

  for (const op of inverse) {
    if (landed.has(slotOf(op)) && verdictOf(target, op) === "apply") {
      target = landOp(target, op);
    }
  }

  return [
    ...inverse.filter((op) => !landed.has(slotOf(op))),
    ...opsBetween(after, target).filter((op) => landed.has(slotOf(op))),
  ] satisfies InverseOp[];
};
