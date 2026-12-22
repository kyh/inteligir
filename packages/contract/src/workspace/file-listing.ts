import type { z } from "zod";

import type { FileKind } from "../files/file-kind.ts";
import type { WorkspaceScope } from "../workspace-scope.ts";
import type { FileCard } from "./derive-file.ts";
import type { WorkspaceFileFields } from "./workspace-file.ts";
import { savedSince } from "./listing-filter.ts";
import type { ListingFilter } from "./listing-filter.ts";
import type { fileSummarySchema, listedFileSchema, treeChildrenSchema } from "./workspace-wire.ts";
import { TREE_CHILDREN_MAX } from "./workspace-wire.ts";
import type { listingSortSchema } from "./listing-sort.ts";
import { byTitle } from "./folder-tree.ts";

export interface ListingRow {
  readonly id: string;
  readonly kind: FileKind;
  readonly title: string;
  readonly parentId: string | null;
  readonly ownerId: string | null;
  readonly url: string | null;
  readonly savedAt: number;
  readonly updatedAt: number;
  readonly pinnedAt: number | null;
  readonly deletedAt: number | null;
}

export type ListingSort = z.infer<typeof listingSortSchema>;

export type SearchRanks = ReadonlyMap<string, number>;

export interface ListingQuery {
  readonly deleted: boolean;
  readonly kinds?: readonly FileKind[];
  readonly parentId?: string | null;
  readonly pinned?: boolean;
  readonly site?: string;
  readonly sinceMs?: number;
  readonly beforeMs?: number;
  readonly order:
    | { readonly by: ListingSort }
    | { readonly by: "rank"; readonly rank: SearchRanks };
  readonly limit: number;
  readonly offset: number;
}

export interface ListingPage<R extends ListingRow> {
  readonly files: readonly R[];
  readonly total: number;
  readonly next: number | null;
  readonly kindCounts: Readonly<Record<FileKind, number>>;
}

export const emptyKindCounts = () =>
  ({
    audio: 0,
    file: 0,
    folder: 0,
    html: 0,
    image: 0,
    url: 0,
    md: 0,
    pdf: 0,
    video: 0,
  }) satisfies Record<FileKind, number>;

export const treeChildrenOf = (rows: readonly Pick<ListingRow, "id" | "kind" | "title">[]) => {
  const notes = rows
    .flatMap((row) => (row.kind === "md" ? [{ id: row.id, kind: row.kind, title: row.title }] : []))
    .toSorted(byTitle);

  return {
    children: notes.slice(0, TREE_CHILDREN_MAX).map(({ id, kind, title }) => ({ id, kind, title })),
    more: notes.length > TREE_CHILDREN_MAX,
  } satisfies z.infer<typeof treeChildrenSchema>;
};

export interface FileListing extends ListingRow {
  readonly card: FileCard;
  readonly fields: WorkspaceFileFields;
  readonly seq: number;
}

export const fileListing = (file: {
  readonly id: string;
  readonly fields: WorkspaceFileFields;
  readonly card: FileCard;
  readonly seq: number;
  readonly updatedAt: number;
}) =>
  ({
    card: file.card,
    deletedAt: file.fields.deletedAt,
    fields: file.fields,
    parentId: file.fields.parentId,
    ownerId: file.fields.ownerId,
    id: file.id,
    kind: file.fields.kind,
    pinnedAt: file.fields.pinnedAt,
    savedAt: file.fields.savedAt,
    seq: file.seq,
    title: file.card.title,
    updatedAt: file.updatedAt,
    url: file.fields.url,
  }) satisfies FileListing;

// reminders stay on the stored card for the reminders list, and out of every other answer
export const answerCard = ({ reminders: _reminders, ...card }: FileCard) => ({
  ...card,
  outline: [...card.outline],
});

type ListedFile = z.infer<typeof listedFileSchema>;

export const listedFile = (row: FileListing, snippet?: string) => {
  const listed: ListedFile = {
    card: answerCard(row.card),
    fields: row.fields,
    id: row.id,
    seq: row.seq,
    updatedAt: row.updatedAt,
  };

  if (snippet !== undefined) {
    listed.snippet = snippet;
  }

  return listed;
};

type ScopeQuery = Pick<ListingQuery, "deleted" | "parentId">;

export const scopeFilter = (scope: WorkspaceScope) => {
  switch (scope.kind) {
    case "all": {
      return { deleted: false } satisfies ScopeQuery;
    }

    case "parent": {
      return { deleted: false, parentId: scope.parentId } satisfies ScopeQuery;
    }

    case "deleted": {
      return { deleted: true } satisfies ScopeQuery;
    }

    default: {
      throw new Error(`unexpected ${String(scope satisfies never)}`);
    }
  }
};

export const filterQuery = (filter: ListingFilter | undefined, now: number) =>
  ({
    sinceMs: savedSince(filter?.savedWithin, now),
    site: filter?.site,
  }) satisfies Pick<ListingQuery, "sinceMs" | "site">;

export const fileSummary = (row: ListingRow) =>
  ({
    parentId: row.parentId,
    id: row.id,
    kind: row.kind,
    pinned: row.pinnedAt !== null,
    savedAt: new Date(row.savedAt).toISOString(),
    title: row.title,
    url: row.url,
  }) satisfies z.infer<typeof fileSummarySchema>;
