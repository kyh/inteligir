import { canonicalJson } from "@repo/contract/workspace/canonical-json";
import { applyPropertyOps } from "@repo/contract/workspace/field-ops";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { liveFileRowSchema } from "@repo/contract/workspace/workspace-wire";
import { z } from "zod";

import { writeFile } from "./file-writes.ts";
import type { LiveFileRow } from "./file-writes.ts";
import { refuse } from "./workspace-refusal.ts";
import { readFile } from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";

export interface PropertyWrite {
  readonly fileId: string;
  readonly ops: readonly PropertyOp[];
}

export const writtenSchema = z.object({ file: liveFileRowSchema });

export const liveRowOf = ({ card, fields, id, seq, updatedAt }: StoredFile) =>
  ({
    card,
    fields,
    id,
    seq,
    updatedAt,
  }) satisfies LiveFileRow;

const isUnchanged = (file: StoredFile, fields: WorkspaceFileFields) =>
  canonicalJson(file.fields) === canonicalJson(fields);

export const writeFields = async (
  scope: WriteScope,
  file: StoredFile,
  fields: WorkspaceFileFields,
) =>
  isUnchanged(file, fields)
    ? liveRowOf(file)
    : await writeFile(scope, { before: file, body: null, fields, fileId: file.id });

/** Fields rewritten because a property's definition changed, which no automation should answer. */
export const rewriteFields = async (
  scope: WriteScope,
  file: StoredFile,
  fields: WorkspaceFileFields,
) =>
  isUnchanged(file, fields)
    ? liveRowOf(file)
    : await writeFile(scope, {
        automated: true,
        before: file,
        body: null,
        fields,
        fileId: file.id,
      });

export const writePropertyOps = async (scope: WriteScope, input: PropertyWrite) => {
  const before = await readFile(scope.tx, scope.accountId, input.fileId);

  if (before === null) {
    return refuse({ kind: "not-found" });
  }

  const outcome = applyPropertyOps(before.fields, input.ops);

  return outcome.kind === "conflict"
    ? refuse({ kind: "conflict" })
    : await writeFields(scope, before, outcome.fields);
};
