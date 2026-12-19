import { canonicalJson } from "@repo/contract/workspace/canonical-json";
import { applyPropertyOps } from "@repo/contract/workspace/field-ops";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { WorkspaceItemFields } from "@repo/contract/workspace/workspace-item";
import { liveItemRowSchema } from "@repo/contract/workspace/workspace-wire";
import { z } from "zod";

import { landItem } from "./workspace-landing.ts";
import type { LiveItemRow } from "./workspace-landing.ts";
import { refuse } from "./workspace-refusal.ts";
import { readItem } from "./workspace-rows.ts";
import type { StoredItem } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export interface PropertyWrite {
  readonly itemId: string;
  readonly ops: readonly PropertyOp[];
}

export const landedSchema = z.object({ item: liveItemRowSchema });

export const liveRowOf = ({ card, fields, id, seq, updatedAt }: StoredItem) =>
  ({
    card,
    fields,
    id,
    seq,
    updatedAt,
  }) satisfies LiveItemRow;

export const landFields = async (
  scope: WriteScope,
  item: StoredItem,
  fields: WorkspaceItemFields,
) =>
  canonicalJson(item.fields) === canonicalJson(fields)
    ? liveRowOf(item)
    : await landItem(scope, { before: item, body: null, fields, itemId: item.id });

export const landPropertyOps = async (scope: WriteScope, input: PropertyWrite) => {
  const before = await readItem(scope.tx, scope.accountId, input.itemId);

  if (before === null) {
    return refuse({ kind: "not-found" });
  }

  const outcome = applyPropertyOps(before.fields, input.ops);

  return outcome.kind === "conflict"
    ? refuse({ kind: "conflict" })
    : await landFields(scope, before, outcome.fields);
};
