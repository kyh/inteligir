import type { LibraryScope } from "@repo/contract/library-scope";
import type { ItemKind } from "@repo/contract/items/item-kind";
import { isFiltered } from "@repo/contract/library/listing-filter";
import type { ListingFilter } from "@repo/contract/library/listing-filter";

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

export const saveTagsOf = (scope: LibraryScope) =>
  (scope.kind === "tag" ? [scope.tag] : []) satisfies string[];
