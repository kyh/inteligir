import type { ListingView } from "@repo/client/listing-view";
import type { LibraryScope } from "@repo/contract/library-scope";
import type { ItemKind } from "@repo/contract/items/item-kind";
import { isFiltered } from "@repo/contract/library/listing-filter";
import type { ListingFilter } from "@repo/contract/library/listing-filter";

import { cellStanding } from "../cloud/cell-standing.ts";
import type { CellRead, CellStanding } from "../cloud/cell-standing.ts";
import type { ListingQuery } from "../cloud/library-queries.ts";
import type { LibrarySort } from "../prefs.ts";

export interface LibraryFilter {
  readonly scope: LibraryScope;
  readonly kind: ItemKind | null;
  readonly sort: LibrarySort;
  readonly words: string | null;
  readonly filter: ListingFilter;
}

export const listingQuery = ({ filter, kind, scope, sort, words }: LibraryFilter) => {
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

export const listingStanding = <V extends { readonly total: number }>(
  read: CellRead<V>,
  sameScope: boolean,
) => {
  const standing = cellStanding(read);

  if (standing.kind !== "answered") {
    return standing satisfies ListingStanding<V>;
  }

  const { data, lent } = standing;

  if (!lent) {
    return { data, from: "own", kind: "answered" } satisfies ListingStanding<V>;
  }

  if (data.total === 0) {
    return { kind: "loading" } satisfies ListingStanding<V>;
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

  const { data, from } = standing;

  return from === "other-scope"
    ? ({ kind: "loading" } satisfies ListingStanding<V>)
    : ({ data, from, kind: "answered" } satisfies ListingStanding<V>);
};

export const saveTagsOf = (scope: LibraryScope) =>
  (scope.kind === "tag" ? [scope.tag] : []) satisfies string[];
