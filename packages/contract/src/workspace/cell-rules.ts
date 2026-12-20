import { canHoldKind } from "../files/file-kind.ts";
import type { FileKind } from "../files/file-kind.ts";
import type { WorkspaceFileFields } from "./workspace-file.ts";

export interface ParentNode {
  readonly kind: FileKind;
  readonly parentId: string | null;
  readonly deletedAt: number | null;
}

export interface ParentReader {
  readonly file: (id: string) => ParentNode | null;
}

export type ParentTarget = { readonly id: string } | { readonly path: string } | null;

export interface OrganizeInput {
  readonly ids: readonly string[];
  readonly parent?: ParentTarget | undefined;
  readonly pinned?: boolean | undefined;
  readonly properties?: Readonly<Record<string, string | number | boolean | null>> | undefined;
  readonly title?: string | undefined;
}

export const lineOf = (reader: ParentReader, from: string | null) => {
  const line = new Set<string>();

  for (let at = from; at !== null && !line.has(at); at = reader.file(at)?.parentId ?? null) {
    line.add(at);
  }

  return line;
};

export const parentRefusal = (
  reader: ParentReader,
  child: { readonly id: string; readonly kind: FileKind },
  parentId: string | null,
) => {
  if (parentId === null) {
    return null;
  }

  const parent = reader.file(parentId);

  if (parent === null || parent.deletedAt !== null) {
    return "not-found" as const;
  }

  return (
    !canHoldKind(parent.kind, child.kind) || lineOf(reader, parentId).has(child.id)
      ? "conflict"
      : null
  ) satisfies "conflict" | "not-found" | null;
};

interface AttachmentOwner {
  readonly id: string;
  readonly kind: FileKind;
  readonly ownerId: string | null;
  readonly deletedAt: number | null;
}

// A file can own attachments one level deep: the owner is a live file that is no folder and no
// attachment itself, and the attachment sits in no folder, since it lists only with its owner.
export const attachmentRefusal = (
  owner: AttachmentOwner | null,
  child: { readonly id: string; readonly kind: FileKind; readonly parentId: string | null },
) => {
  if (owner === null || owner.deletedAt !== null) {
    return "not-found" as const;
  }

  return (
    child.parentId !== null ||
    child.kind === "folder" ||
    owner.kind === "folder" ||
    owner.ownerId !== null ||
    owner.id === child.id
      ? "conflict"
      : null
  ) satisfies "conflict" | null;
};

const pinnedAtAfter = (held: number | null, pinned: boolean | undefined, now: number) => {
  if (pinned === undefined || pinned === (held !== null)) {
    return held;
  }

  return pinned ? now : null;
};

const propertiesAfter = (
  held: WorkspaceFileFields["properties"],
  set: OrganizeInput["properties"],
) =>
  set === undefined
    ? held
    : (Object.fromEntries(
        Object.entries({ ...held, ...set }).filter(
          ([key, value]) => value !== null || !Object.hasOwn(set, key),
        ),
      ) satisfies WorkspaceFileFields["properties"]);

export const organized = (
  fields: WorkspaceFileFields,
  input: OrganizeInput,
  parentId: string | null | undefined,
  now: number,
) =>
  ({
    ...fields,
    parentId: parentId === undefined ? fields.parentId : parentId,
    pinnedAt: pinnedAtAfter(fields.pinnedAt, input.pinned, now),
    properties: propertiesAfter(fields.properties, input.properties),
    title: input.title ?? fields.title,
  }) satisfies WorkspaceFileFields;

export const fileBlobsOf = (fields: WorkspaceFileFields, bodyFiles: readonly string[]) =>
  [
    ...new Set([fields.originalSha, fields.coverSha, ...bodyFiles].filter((sha) => sha !== null)),
  ] satisfies string[];
