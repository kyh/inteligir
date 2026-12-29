import { ORPCError } from "@orpc/server";

import { os, requireSession } from "../orpc.ts";
import { addTikTokLinks, countUnsaved } from "./bookmark-queue.ts";
import { isSyncing, startBookmarkSync } from "./sync-bookmarks.ts";
import { askX, disconnectX, readXConnection, X_CALLBACK_URL } from "./x-connection.ts";

const { overview, sync, tiktok, x } = os.connections.use(requireSession);

const DONE = { done: true } as const;

export const connectionsRouter = {
  overview: overview.handler(async ({ context }) => {
    const { id } = context.session.user;

    return {
      ...(await countUnsaved(id)),
      running: await isSyncing(id),
      x: await readXConnection(id),
      xCallbackUrl: X_CALLBACK_URL,
    };
  }),
  sync: sync.handler(({ context }) => {
    startBookmarkSync(context.session.user.id);

    return DONE;
  }),
  tiktok: {
    import: tiktok.import.handler(async ({ context, input }) => {
      const { id } = context.session.user;
      const added = await addTikTokLinks(id, input.links);
      startBookmarkSync(id);

      return { added };
    }),
  },
  x: {
    connect: x.connect.handler(async ({ context, input }) => {
      const url = await askX(context.session.user.id, input.app);

      if (url === null) {
        throw new ORPCError("NOT_FOUND", {
          message: "Paste your X app's client ID and secret first.",
        });
      }

      return { url };
    }),
    disconnect: x.disconnect.handler(async ({ context }) => {
      await disconnectX(context.session.user.id);

      return DONE;
    }),
  },
};
