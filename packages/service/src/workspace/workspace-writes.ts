import { canonicalJson } from "@repo/contract/workspace/canonical-json";
import { applyPropertyOps } from "@repo/contract/workspace/field-ops";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { liveFileRowSchema } from "@repo/contract/workspace/workspace-wire";
import { z } from "zod";

import { landFile } from "./workspace-landing.ts";
import type { LiveFileRow } from "./workspace-landing.ts";
import { refuse } from "./workspace-refusal.ts";
import { readFile } from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export interface PropertyWrite {
  readonly fileId: string;
  readonly ops: readonly PropertyOp[];
}

export const landedSchema = z.object({ file: liveFileRowSchema });

export const liveRowOf = ({ card, fields, id, seq, updatedAt }: StoredFile) =>
  ({
    card,
    fields,
    id,
    seq,
    updatedAt,
  }) satisfies LiveFileRow;

export const landFields = async (
  scope: WriteScope,
  file: StoredFile,
  fields: WorkspaceFileFields,
) =>
  canonicalJson(file.fields) === canonicalJson(fields)
    ? liveRowOf(file)
    : await landFile(scope, { before: file, body: null, fields, fileId: file.id });

export const landPropertyOps = async (scope: WriteScope, input: PropertyWrite) => {
  const before = await readFile(scope.tx, scope.accountId, input.fileId);

  if (before === null) {
    return refuse({ kind: "not-found" });
  }

  const outcome = applyPropertyOps(before.fields, input.ops);

  return outcome.kind === "conflict"
    ? refuse({ kind: "conflict" })
    : await landFields(scope, before, outcome.fields);
};
