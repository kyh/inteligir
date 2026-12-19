import type { ListingView } from "@repo/client/listing-view";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { ItemKind } from "@repo/contract/items/item-kind";
import { isFiltered } from "@repo/contract/workspace/listing-filter";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";

import { cellStanding } from "../cloud/cell-standing.ts";
import type { CellRead, CellStanding } from "../cloud/cell-standing.ts";
import type { ListingQuery } from "@repo/client/workspace-queries";
import type { WorkspaceSort } from "../prefs.ts";

export interface WorkspaceFilter {
  readonly scope: WorkspaceScope;
  readonly kind: ItemKind | null;
  readonly sort: WorkspaceSort;
  readonly words: string | null;
  readonly filter: ListingFilter;
}

export const listingQuery = ({ filter, kind, scope, sort, words }: WorkspaceFilter) => {
  const query: ListingQuery = { scope, sort };

  if (isFiltered(filter)) {
    query.filter = filter;
  }

  if (kind !== null) {
    query.kinds = [kind];
  }

  if (words !== null) {
    query.words = words;
    query.meaning = true;
  }

  return query;
};

export type ListingStanding<V = ListingView> =
  | {
      readonly kind: "answered";
      readonly data: V;
      readonly from: "own" | "same-scope" | "other-scope";
    }
  | Exclude<CellStanding<V>, { readonly kind: "answered" }>;

export const listingStanding = <V>(read: CellRead<V>, sameScope: boolean) => {
  const standing = cellStanding(read);

  if (standing.kind !== "answered") {
    return standing satisfies ListingStanding<V>;
  }

  const { data, lent } = standing;

  if (!lent) {
    return { data, from: "own", kind: "answered" } satisfies ListingStanding<V>;
  }

  return {
    data,
    from: sameScope ? "same-scope" : "other-scope",
    kind: "answered",
  } satisfies ListingStanding<V>;
};

export const ownScopeOnly = <V>(standing: ListingStanding<V>) => {
  if (standing.kind !== "answered") {
    return standing;
  }

  return standing.from === "other-scope"
    ? ({ kind: "loading" } satisfies ListingStanding<V>)
    : standing;
};
