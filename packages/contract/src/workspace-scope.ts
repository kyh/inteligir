import { z } from "zod";

const ITEM_SCOPES = [
  z.object({ kind: z.literal("all") }),
  z.object({ kind: z.literal("parent"), parentId: z.uuid() }),
] as const;

export const itemScopeSchema = z.discriminatedUnion("kind", ITEM_SCOPES);

export const workspaceScopeSchema = z.discriminatedUnion("kind", [
  ...ITEM_SCOPES,
  z.object({ kind: z.literal("deleted") }),
]);

export type WorkspaceScope = z.infer<typeof workspaceScopeSchema>;

const EVERY_ITEM: WorkspaceScope = { kind: "all" };

export const listedScope = (scope: WorkspaceScope, folders: readonly { readonly id: string }[]) =>
  scope.kind === "parent" && !folders.some((folder) => folder.id === scope.parentId)
    ? EVERY_ITEM
    : scope;

export const WORKSPACE_SELECTION_MAX = 200;
