import type { PageFetch } from "../pages/page-fetch.ts";
import type { SavedPage } from "../pages/saved-page.ts";
import type { BookmarkSource, FoundBookmark, WaitingBookmark } from "./bookmark-queue.ts";
import type { ConnectedSource } from "./connection-store.ts";

/** Makes the note of a bookmark this source found. Throws to have it tried again later. */
type ReadPage = (fetch: PageFetch, item: WaitingBookmark) => Promise<SavedPage>;

/** A source of bookmarks: how its bookmarks become notes. */
export interface BookmarkPlugin {
  readonly page: ReadPage;
  readonly source: BookmarkSource;
}

/** One that is asked every hour what is new in the account its owner connected. */
export interface ConnectedPlugin extends BookmarkPlugin {
  /**
   * The bookmarks that aren't known yet, the last made first, or null while no account is connected.
   * `isFirst` on the first look at an account. Throws a `PluginRefusalError` the owner can act on.
   */
  readonly find: (userId: string, isFirst: boolean) => Promise<readonly FoundBookmark[] | null>;
  readonly source: ConnectedSource;
}
