import { canHoldKind } from "../items/item-kind.ts";
import { movedTag } from "../knowledge/tag-grammar.ts";
import type { TagMove } from "../knowledge/tag-grammar.ts";
import type { ItemKind } from "../items/item-kind.ts";
import { mergeListField } from "./field-ops.ts";
import type { LibraryItemFields } from "./library-item.ts";

export interface ParentNode {
  readonly kind: ItemKind;
  readonly parentId: string | null;
  readonly deletedAt: number | null;
}

export interface ParentReader {
  readonly item: (id: string) => ParentNode | null;
}

export type ParentTarget = { readonly id: string } | { readonly path: string } | null;

export type InboxMove = "new" | "done" | { readonly snoozeUntil: number };

export interface OrganizeInput {
  readonly ids: readonly string[];
  readonly addTags?: readonly string[] | undefined;
  readonly removeTags?: readonly string[] | undefined;
  readonly parent?: ParentTarget | undefined;
  readonly pinned?: boolean | undefined;
  readonly properties?: Readonly<Record<string, string | number | boolean | null>> | undefined;
  readonly title?: string | undefined;
  readonly inbox?: InboxMove | undefined;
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

const tagKey = (tag: string) => tag.toLowerCase();

const tagsAfter = (tags: string[], input: OrganizeInput) => {
  if (input.addTags === undefined && input.removeTags === undefined) {
    return tags;
  }

  const removed = new Set((input.removeTags ?? []).map(tagKey));
  const kept = tags.filter((tag) => !removed.has(tagKey(tag)));
  const held = new Set(kept.map(tagKey));
  const added = (input.addTags ?? []).filter((tag) => !held.has(tagKey(tag)));

  return mergeListField("tags", tags, tags, [...kept, ...added]);
};

const uniqueTags = (tags: readonly string[]) => {
  const seen = new Set<string>();

  return tags.filter((tag) => {
    const key = tagKey(tag);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
};

export const retaggedFields = (fields: LibraryItemFields, move: TagMove) =>
  ({
    ...fields,
    tags: uniqueTags(fields.tags.flatMap((tag) => movedTag(tag, move) ?? [])),
  }) satisfies LibraryItemFields;

const pinnedAtAfter = (held: number | null, pinned: boolean | undefined, now: number) => {
  if (pinned === undefined || pinned === (held !== null)) {
    return held;
  }

  return pinned ? now : null;
};

export const inboxStateOf = (move: InboxMove) =>
  (move === "new" || move === "done"
    ? { state: move }
    : { state: "snoozed", until: move.snoozeUntil }) satisfies LibraryItemFields["inbox"];

export const snoozeOf = (move: InboxMove | undefined) =>
  move === undefined || move === "new" || move === "done" ? null : move.snoozeUntil;

const propertiesAfter = (
  held: LibraryItemFields["properties"],
  set: OrganizeInput["properties"],
) =>
  set === undefined
    ? held
    : (Object.fromEntries(
        Object.entries({ ...held, ...set }).filter(
          ([key, value]) => value !== null || !Object.hasOwn(set, key),
        ),
      ) satisfies LibraryItemFields["properties"]);

const inboxAfter = (held: LibraryItemFields["inbox"], move: InboxMove | undefined) =>
  move === undefined ? held : inboxStateOf(move);

export const organized = (
  fields: LibraryItemFields,
  input: OrganizeInput,
  parentId: string | null | undefined,
  now: number,
) =>
  ({
    ...fields,
    inbox: inboxAfter(fields.inbox, input.inbox),
    parentId: parentId === undefined ? fields.parentId : parentId,
    pinnedAt: pinnedAtAfter(fields.pinnedAt, input.pinned, now),
    properties: propertiesAfter(fields.properties, input.properties),
    tags: tagsAfter(fields.tags, input),
    title: input.title ?? fields.title,
  }) satisfies LibraryItemFields;

export const itemFilesOf = (fields: LibraryItemFields, bodyFiles: readonly string[]) =>
  [
    ...new Set(
      [fields.originalSha, fields.editedSha, fields.coverSha, ...bodyFiles].filter(
        (sha) => sha !== null,
      ),
    ),
  ] satisfies string[];
