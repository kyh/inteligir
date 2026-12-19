import { canHoldKind } from "../items/item-kind.ts";
import type { ItemKind } from "../items/item-kind.ts";
import type { WorkspaceItemFields } from "./workspace-item.ts";

export interface ParentNode {
  readonly kind: ItemKind;
  readonly parentId: string | null;
  readonly deletedAt: number | null;
}

export interface ParentReader {
  readonly item: (id: string) => ParentNode | null;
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

  for (let at = from; at !== null && !line.has(at); at = reader.item(at)?.parentId ?? null) {
    line.add(at);
  }

  return line;
};

export const parentRefusal = (
  reader: ParentReader,
  child: { readonly id: string; readonly kind: ItemKind },
  parentId: string | null,
) => {
  if (parentId === null) {
    return null;
  }

  const parent = reader.item(parentId);

  if (parent === null || parent.deletedAt !== null) {
    return "not-found" as const;
  }

  return (
    !canHoldKind(parent.kind, child.kind) || lineOf(reader, parentId).has(child.id)
      ? "conflict"
      : null
  ) satisfies "conflict" | "not-found" | null;
};

const pinnedAtAfter = (held: number | null, pinned: boolean | undefined, now: number) => {
  if (pinned === undefined || pinned === (held !== null)) {
    return held;
  }

  return pinned ? now : null;
};

const propertiesAfter = (
  held: WorkspaceItemFields["properties"],
  set: OrganizeInput["properties"],
) =>
  set === undefined
    ? held
    : (Object.fromEntries(
        Object.entries({ ...held, ...set }).filter(
          ([key, value]) => value !== null || !Object.hasOwn(set, key),
        ),
      ) satisfies WorkspaceItemFields["properties"]);

export const organized = (
  fields: WorkspaceItemFields,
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
  }) satisfies WorkspaceItemFields;

export const itemFilesOf = (fields: WorkspaceItemFields, bodyFiles: readonly string[]) =>
  [
    ...new Set([fields.originalSha, fields.coverSha, ...bodyFiles].filter((sha) => sha !== null)),
  ] satisfies string[];
