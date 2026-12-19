import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { ItemKind } from "@repo/contract/items/item-kind";

const LISTING_PAGE = 100;

export interface WorkspaceFilter {
  readonly scope: WorkspaceScope;
  readonly kinds: ReadonlySet<ItemKind>;
  readonly words: string;
}

export const listingPage = ({ kinds, scope, words }: WorkspaceFilter) => ({
  kinds: kinds.size === 0 ? undefined : [...kinds],
  limit: LISTING_PAGE,
  scope,
  words: words === "" ? undefined : words,
});
