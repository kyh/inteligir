import { ORPCError } from "@orpc/server";

import { os, requireSession } from "../orpc.ts";
import { addTikTokLinks, countUnsaved } from "./bookmark-queue.ts";
import { isSyncing, startBookmarkSync } from "./sync-bookmarks.ts";
import { askX, disconnectX, readXConnection, X_CALLBACK_URL } from "./x-connection.ts";

const { overview, sync, tiktok, x } = os.connections.use(requireSession);

const DONE = { done: true } as const;

export const connectionsRouter = {
  overview: overview.handler(async () => ({
    ...(await countUnsaved()),
    running: await isSyncing(),
    x: await readXConnection(),
    xCallbackUrl: X_CALLBACK_URL,
  })),
  sync: sync.handler(() => {
    startBookmarkSync();

    return DONE;
  }),
  tiktok: {
    import: tiktok.import.handler(async ({ input }) => {
      const added = await addTikTokLinks(input.links);
      startBookmarkSync();

      return { added };
    }),
  },
  x: {
    connect: x.connect.handler(async ({ input }) => {
      const url = await askX(input.app);

      if (url === null) {
        throw new ORPCError("NOT_FOUND", {
          message: "Paste your X app's client ID and secret first.",
        });
      }

      return { url };
    }),
    disconnect: x.disconnect.handler(async () => {
      await disconnectX();

      return DONE;
    }),
  },
};
