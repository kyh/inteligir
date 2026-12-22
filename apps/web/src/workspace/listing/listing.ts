import type { ListingView } from "@repo/client/listing-view";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { FileKind } from "@repo/contract/files/file-kind";
import { isFiltered } from "@repo/contract/workspace/listing-filter";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";

import { readStatus } from "../cloud/read-status.ts";
import type { WorkspaceRead, ReadStatus } from "../cloud/read-status.ts";
import type { ListingQuery } from "@repo/client/workspace-queries";
import type { WorkspaceSort } from "../prefs.ts";

export interface WorkspaceFilter {
  readonly scope: WorkspaceScope;
  readonly kind: FileKind | null;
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

export type ListingStatus<V = ListingView> =
  | {
      readonly kind: "answered";
      readonly data: V;
      readonly from: "own" | "same-scope" | "other-scope";
    }
  | Exclude<ReadStatus<V>, { readonly kind: "answered" }>;

export const listingStatus = <V>(read: WorkspaceRead<V>, sameScope: boolean) => {
  const status = readStatus(read);

  if (status.kind !== "answered") {
    return status satisfies ListingStatus<V>;
  }

  const { data, lent } = status;

  if (!lent) {
    return { data, from: "own", kind: "answered" } satisfies ListingStatus<V>;
  }

  return {
    data,
    from: sameScope ? "same-scope" : "other-scope",
    kind: "answered",
  } satisfies ListingStatus<V>;
};

export const ownScopeOnly = <V>(status: ListingStatus<V>) => {
  if (status.kind !== "answered") {
    return status;
  }

  return status.from === "other-scope" ? ({ kind: "loading" } satisfies ListingStatus<V>) : status;
};
