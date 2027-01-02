import { ORPCError } from "@orpc/server";

import { os, requireSession } from "../orpc.ts";
import { countUnsaved } from "./bookmark-queue.ts";
import { isBringingIn, startBringingIn } from "./bring-in.ts";
import { forgetConnection, readConnection } from "./connection-store.ts";
import { PluginRefusalError } from "./plugin-refusal-error.ts";
import { connectRaindrop } from "./raindrop/raindrop-plugin.ts";
import { addTikTokLinks } from "./tiktok/tiktok-plugin.ts";
import { askX, disconnectX, X_CALLBACK_URL } from "./x/x-connection.ts";

const { overview, raindrop, sync, tiktok, x } = os.plugins.use(requireSession);

const DONE = { done: true } as const;

export const pluginsRouter = {
  overview: overview.handler(async ({ context }) => {
    const { id } = context.session.user;

    return {
      ...(await countUnsaved(id)),
      raindrop: await readConnection(id, "raindrop"),
      running: await isBringingIn(id),
      x: await readConnection(id, "x"),
      xCallbackUrl: X_CALLBACK_URL,
    };
  }),
  raindrop: {
    connect: raindrop.connect.handler(async ({ context, input }) => {
      const { id } = context.session.user;

      try {
        await connectRaindrop(id, input.token);
      } catch (error) {
        if (error instanceof PluginRefusalError) {
          throw new ORPCError("UNPROCESSABLE_CONTENT", { cause: error, message: error.message });
        }

        throw error;
      }

      startBringingIn(id);

      return DONE;
    }),
    disconnect: raindrop.disconnect.handler(async ({ context }) => {
      await forgetConnection(context.session.user.id, "raindrop");

      return DONE;
    }),
  },
  sync: sync.handler(({ context }) => {
    startBringingIn(context.session.user.id);

    return DONE;
  }),
  tiktok: {
    import: tiktok.import.handler(async ({ context, input }) => {
      const { id } = context.session.user;
      const added = await addTikTokLinks(id, input.links);
      startBringingIn(id);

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
