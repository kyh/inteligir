import type { BookmarkSource } from "./bookmark-queue.ts";
import type { BookmarkPlugin, ConnectedPlugin } from "./plugin.ts";
import { raindropPlugin } from "./raindrop/raindrop-plugin.ts";
import { tiktokPlugin } from "./tiktok/tiktok-plugin.ts";
import { xPlugin } from "./x/x-plugin.ts";

/** Every source of bookmarks. A new one is a folder beside these and a line here. */
export const PLUGINS = {
  raindrop: raindropPlugin,
  tiktok: tiktokPlugin,
  x: xPlugin,
} satisfies Record<BookmarkSource, BookmarkPlugin>;

/** Those that are asked every hour what is new. */
export const CONNECTED_PLUGINS: readonly ConnectedPlugin[] = [PLUGINS.raindrop, PLUGINS.x];
