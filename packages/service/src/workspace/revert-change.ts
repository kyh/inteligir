import { canonicalJson } from "@repo/contract/workspace/canonical-json";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { workspaceFileFieldsSchema } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";

import { applyInverse, composeInverse } from "./inverse-ops.ts";
import type { InverseOp } from "./inverse-ops.ts";

export type SetEntry =
  | { readonly kind: "made"; readonly fields: WorkspaceFileFields }
  | { readonly kind: "changed"; readonly inverse: readonly InverseOp[] };

export interface BodyEntry {
  readonly blocksBefore: readonly BodyBlock[];
  readonly versionBefore: number;
  readonly versionAfter: number;
}

export interface FileEntry {
  readonly fields: SetEntry;
  readonly body: BodyEntry | null;
}

export const nextEntry = (
  entry: SetEntry | null,
  before: WorkspaceFileFields | null,
  after: WorkspaceFileFields,
) =>
  (before === null || entry?.kind === "made"
    ? { fields: after, kind: "made" }
    : {
        inverse: composeInverse(entry?.inverse ?? [], before, after),
        kind: "changed",
      }) satisfies SetEntry;

export interface FileNow {
  readonly fields: WorkspaceFileFields;
  readonly bodyVersion: number;
}

export interface FileBack extends FileNow {
  readonly blocks: readonly BodyBlock[] | null;
}

export type FileRevert =
  | { readonly kind: "unchanged" }
  | { readonly kind: "revert"; readonly back: FileBack }
  | { readonly kind: "keep" };

export interface FileRevertInput {
  readonly entry: FileEntry;
  readonly now: FileBack;
  readonly at: number;
}

const UNCHANGED: FileRevert = { kind: "unchanged" };
const EDITED_SINCE: FileRevert = { kind: "keep" };

const changedBack = (now: FileBack, ops: readonly InverseOp[], body: BodyEntry | null) => {
  const outcome = applyInverse(now.fields, ops);

  if (outcome.kind === "conflict" || !workspaceFileFieldsSchema.validate(outcome.fields)) {
    return EDITED_SINCE;
  }

  if (body === null) {
    return (
      outcome.changed ? { back: { ...now, fields: outcome.fields }, kind: "revert" } : UNCHANGED
    ) satisfies FileRevert;
  }

  return {
    back: { blocks: body.blocksBefore, bodyVersion: body.versionBefore, fields: outcome.fields },
    kind: "revert",
  } satisfies FileRevert;
};

const madeBack = (made: WorkspaceFileFields, now: FileBack, at: number) => {
  if (now.fields.deletedAt !== null) {
    return UNCHANGED;
  }

  if (canonicalJson(now.fields) !== canonicalJson(made)) {
    return EDITED_SINCE;
  }

  return {
    back: { ...now, fields: { ...now.fields, deletedAt: at } },
    kind: "revert",
  } satisfies FileRevert;
};

export const revertFileChange = (input: FileRevertInput) => {
  const { entry, now } = input;

  if (entry.body !== null && now.bodyVersion !== entry.body.versionAfter) {
    return EDITED_SINCE;
  }

  return entry.fields.kind === "made"
    ? madeBack(entry.fields.fields, now, input.at)
    : changedBack(now, entry.fields.inverse, entry.body);
};

export interface HeldEntry {
  readonly entry: FileEntry;
  readonly now: FileNow;
}

interface ChangeSetEntries {
  readonly id: string;
  readonly files: ReadonlyMap<string, HeldEntry>;
}

export interface ChangeSetsRevertInput {
  readonly sets: readonly ChangeSetEntries[];
  readonly at: number;
}

interface KeptChange {
  readonly setId: string;
  readonly fileId: string;
}

interface ChangeSetsRevert {
  readonly files: ReadonlyMap<string, FileBack>;
  readonly kept: readonly KeptChange[];
}

export const revertChangeSets = (input: ChangeSetsRevertInput) => {
  const files = new Map<string, FileBack>();
  const kept: KeptChange[] = [];

  for (const set of input.sets) {
    for (const [fileId, held] of set.files) {
      const now = files.get(fileId) ?? { ...held.now, blocks: null };
      const verdict = revertFileChange({ at: input.at, entry: held.entry, now });

      if (verdict.kind === "keep") {
        kept.push({ fileId, setId: set.id });
      } else if (verdict.kind === "revert") {
        files.set(fileId, verdict.back);
      }
    }
  }

  return { files, kept } satisfies ChangeSetsRevert;
};
