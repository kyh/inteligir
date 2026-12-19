import { z } from "zod";

const ITEM_SCOPES = [
  z.object({ kind: z.literal("all") }),
  z.object({ kind: z.literal("parent"), parentId: z.uuid() }),
] as const;

export const itemScopeSchema = z.discriminatedUnion("kind", ITEM_SCOPES);

export const libraryScopeSchema = z.discriminatedUnion("kind", [
  ...ITEM_SCOPES,
  z.object({ kind: z.literal("deleted") }),
]);

export type LibraryScope = z.infer<typeof libraryScopeSchema>;

const EVERY_ITEM: LibraryScope = { kind: "all" };

export const listedScope = (scope: LibraryScope, folders: readonly { readonly id: string }[]) =>
  scope.kind === "parent" && !folders.some((folder) => folder.id === scope.parentId)
    ? EVERY_ITEM
    : scope;

export const LIBRARY_SELECTION_MAX = 200;
