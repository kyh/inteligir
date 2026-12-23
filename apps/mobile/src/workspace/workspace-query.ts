import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { FileKind } from "@repo/contract/files/file-kind";

const LISTING_PAGE = 100;

export interface WorkspaceFilter {
  readonly scope: WorkspaceScope;
  readonly kinds: ReadonlySet<FileKind>;
  readonly words: string;
}

export const listingPage = ({ kinds, scope, words }: WorkspaceFilter) => ({
  kinds: kinds.size === 0 ? undefined : [...kinds],
  limit: LISTING_PAGE,
  meaning: words !== "",
  scope,
  words: words === "" ? undefined : words,
});
