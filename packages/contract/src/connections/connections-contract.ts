import { z } from "zod";

import { protectedBase } from "../base.ts";
import {
  connectionsOverviewSchema,
  connectXInput,
  importTikTokInput,
} from "./connections-schema.ts";

const doneSchema = z.object({ done: z.literal(true) });

/** What brings the owner's bookmarks elsewhere into the vault. The dashboard's alone. */
export const connectionsContract = {
  overview: protectedBase.output(connectionsOverviewSchema),
  /** Answers at once: the overview says when it has ended. */
  sync: protectedBase.output(doneSchema),
  tiktok: {
    import: protectedBase.input(importTikTokInput).output(z.object({ added: z.number() })),
  },
  x: {
    /** Answers the page at X where the owner lets this site in. */
    connect: protectedBase
      .errors({ NOT_FOUND: { message: "Paste your X app's client ID and secret first." } })
      .input(connectXInput)
      .output(z.object({ url: z.url() })),
    disconnect: protectedBase.output(doneSchema),
  },
};
