import type { z } from "zod";

import {
  emptyKindCounts,
  filterQuery,
  listedFile,
  scopeFilter,
  treeChildrenOf,
} from "../workspace/file-listing.ts";
import type {
  FileListing,
  ListingPage,
  ListingQuery,
  ListingRow,
  ListingSort,
  SearchRanks,
} from "../workspace/file-listing.ts";
import { FolderTree } from "../workspace/folder-tree.ts";
import { onSite } from "../workspace/listing-filter.ts";
import { listingSortSchema } from "../workspace/listing-sort.ts";
import { compareText } from "../workspace/order-key.ts";
import type { listingPageInputSchema, sweptSchema } from "../workspace/workspace-wire.ts";

const pinRank = (row: ListingRow) => (row.pinnedAt === null ? 1 : 0);

const bySort = (a: ListingRow, b: ListingRow, sort: ListingSort) => {
  switch (sort) {
    case "saved": {
      return b.savedAt - a.savedAt;
    }

    case "modified": {
      return b.updatedAt - a.updatedAt;
    }

    case "title": {
      return compareText(a.title.toLowerCase(), b.title.toLowerCase());
    }

    default: {
      throw new Error(`unexpected ${String(sort satisfies never)}`);
    }
  }
};

const place = (row: ListingRow) => ({ id: row.id, parentId: row.parentId, title: row.title });

const listsAlone = (row: Pick<ListingRow, "kind" | "ownerId">) =>
  row.kind !== "folder" && row.ownerId === null;

const narrows = (row: ListingRow, query: ListingQuery) =>
  (query.site === undefined || onSite(row.url, query.site)) &&
  (query.sinceMs === undefined || row.savedAt >= query.sinceMs) &&
  (query.beforeMs === undefined || row.savedAt < query.beforeMs);

/**
 * The listing's rules written plainly over rows in memory: what the fake workspace lists by, and what
 * the parity suite holds the server's SQL to.
 */
export class WorkspaceIndex<R extends ListingRow> {
  private readonly entries = new Map<string, R>();
  private readonly sorted = new Map<string, readonly string[]>();
  private held: FolderTree | null = null;

  upsert(row: R) {
    const prior = this.entries.get(row.id);
    this.entries.set(row.id, row);

    if (
      prior === undefined ||
      prior.parentId !== row.parentId ||
      prior.title !== row.title ||
      prior.kind !== row.kind ||
      prior.deletedAt !== row.deletedAt
    ) {
      this.held = null;
    }

    if (
      prior === undefined ||
      prior.deletedAt !== row.deletedAt ||
      prior.pinnedAt !== row.pinnedAt
    ) {
      this.sorted.clear();

      return;
    }

    for (const sort of listingSortSchema.options) {
      if (bySort(prior, row, sort) !== 0) {
        this.dropSort(sort);
      }
    }
  }

  remove(id: string) {
    if (this.entries.delete(id)) {
      this.sorted.clear();
      this.held = null;
    }
  }

  tree() {
    this.held ??= new FolderTree(
      [...this.entries.values()].flatMap((row) =>
        row.deletedAt === null && row.kind === "folder" ? [row] : [],
      ),
    );

    return this.held;
  }

  files(query: ListingQuery) {
    const kinds = query.kinds === undefined ? null : new Set(query.kinds);

    const order =
      query.order.by === "rank"
        ? this.rankOrder(query.deleted, query.order.rank)
        : this.membersSorted(query.deleted, query.order.by);

    const within =
      query.parentId === undefined || query.parentId === null
        ? null
        : this.tree().subtree(query.parentId);

    const kindCounts = emptyKindCounts();
    const matched: R[] = [];

    for (const id of order) {
      const row = this.entries.get(id);

      if (row === undefined || !this.passes(row, query, within)) {
        continue;
      }

      kindCounts[row.kind] += 1;

      if (kinds === null || kinds.has(row.kind)) {
        matched.push(row);
      }
    }

    const end = query.offset + query.limit;

    return {
      files: matched.slice(query.offset, end),
      kindCounts,
      next: end < matched.length ? end : null,
      total: matched.length,
    } satisfies ListingPage<R>;
  }

  scopes() {
    const direct = new Map<string, number>();
    let total = 0;

    for (const row of this.rowsOf(this.membersSorted(false, "saved"))) {
      if (!listsAlone(row)) {
        continue;
      }

      total += 1;

      const parentId = this.tree().liveParentOf(row.parentId, row.id);

      if (parentId !== null) {
        direct.set(parentId, (direct.get(parentId) ?? 0) + 1);
      }
    }

    let deleted = 0;

    for (const row of this.entries.values()) {
      if (row.deletedAt !== null && row.ownerId === null) {
        deleted += 1;
      }
    }

    return {
      deleted,
      folders: this.tree().counts(direct),
      total,
    };
  }

  titles() {
    return {
      folders: [...this.entries.values()]
        .flatMap((row) => (row.deletedAt === null && row.kind === "folder" ? [place(row)] : []))
        .toSorted((a, b) => (a.id < b.id ? -1 : Number(a.id > b.id))),
      targets: this.rowsOf(this.membersSorted(false, "title")).flatMap((row) =>
        listsAlone(row) ? [place(row)] : [],
      ),
    };
  }

  private rowsOf(ids: readonly string[]) {
    return ids.flatMap((id) => this.entries.get(id) ?? []);
  }

  children(parentId: string | null) {
    const tree = this.tree();

    const rows = [...this.entries.values()].flatMap((row) =>
      row.deletedAt === null &&
      row.ownerId === null &&
      tree.liveParentOf(row.parentId, row.id) === parentId
        ? [row]
        : [],
    );

    return treeChildrenOf(rows);
  }

  private passes(row: R, query: ListingQuery, within: ReadonlySet<string> | null) {
    const parentId = this.tree().liveParentOf(row.parentId, row.id);

    return (
      (query.deleted ? row.ownerId === null : listsAlone(row)) &&
      (query.parentId !== null || parentId === null) &&
      (within === null || (parentId !== null && within.has(parentId))) &&
      (query.pinned === undefined || (row.pinnedAt !== null) === query.pinned) &&
      narrows(row, query)
    );
  }

  private dropSort(sort: ListingSort) {
    this.sorted.delete(`live:${sort}`);
    this.sorted.delete(`deleted:${sort}`);
  }

  private membersSorted(deleted: boolean, sort: ListingSort) {
    const cacheKey = `${deleted ? "deleted" : "live"}:${sort}`;
    const cached = this.sorted.get(cacheKey);

    if (cached !== undefined) {
      return cached;
    }

    const order = [...this.entries.values()]
      .flatMap((row) => ((row.deletedAt !== null) === deleted ? [row] : []))
      .toSorted((a, b) => pinRank(a) - pinRank(b) || bySort(a, b, sort) || compareText(a.id, b.id))
      .map((row) => row.id);

    this.sorted.set(cacheKey, order);

    return order;
  }

  private rankOrder(deleted: boolean, ranks: SearchRanks) {
    return [...ranks.keys()]
      .flatMap((id) => {
        const row = this.entries.get(id);

        return row === undefined || (row.deletedAt !== null) !== deleted ? [] : [row];
      })
      .toSorted(
        (a, b) =>
          pinRank(a) - pinRank(b) ||
          (ranks.get(a.id) ?? 0) - (ranks.get(b.id) ?? 0) ||
          b.savedAt - a.savedAt ||
          compareText(a.id, b.id),
      )
      .map((row) => row.id);
  }
}

export interface SearchHits {
  readonly rank: SearchRanks;
  readonly passage: (id: string) => string | null;
}

export const listingPageOf = <R extends ListingRow>(
  index: WorkspaceIndex<R>,
  input: z.output<typeof listingPageInputSchema>,
  search: (words: string, deleted: boolean) => SearchHits,
  whole: (row: R) => FileListing,
  now: number,
) => {
  const filter = scopeFilter(input.scope);
  const hits = input.words === undefined ? null : search(input.words, filter.deleted);

  const page = index.files({
    ...filter,
    ...filterQuery(input.filter, now),
    kinds: input.kinds,
    limit: input.limit,
    offset: input.cursor,
    order: hits === null ? { by: input.sort } : { by: "rank", rank: hits.rank },
  });

  return {
    cursor: page.next,
    files: page.files.map((row) =>
      listedFile(whole(row), hits === null ? undefined : (hits.passage(row.id) ?? row.title)),
    ),
    kindCounts: page.kindCounts,
    total: page.total,
  };
};

export const sweptIds = <R extends ListingRow>(
  index: WorkspaceIndex<R>,
  swept: z.infer<typeof sweptSchema>,
  now: number,
) => {
  const except = new Set(swept.except);

  return index
    .files({
      ...scopeFilter(swept.scope),
      ...filterQuery(swept.filter, now),
      kinds: swept.kinds,
      limit: Number.MAX_SAFE_INTEGER,
      offset: 0,
      order: { by: "saved" },
    })
    .files.flatMap((row) => (except.has(row.id) ? [] : [row.id]));
};
