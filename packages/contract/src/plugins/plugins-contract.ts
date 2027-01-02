import { z } from "zod";

import { doneSchema, vaultBase } from "../vault/vault-base.ts";
import {
  pluginsOverviewSchema,
  connectXInput,
  importTikTokInput,
  raindropTokenInput,
} from "./plugins-schema.ts";

/** What brings things from elsewhere into the vault. The dashboard's alone. */
export const pluginsContract = {
  overview: vaultBase.output(pluginsOverviewSchema),
  raindrop: {
    connect: vaultBase.input(raindropTokenInput).output(doneSchema),
    disconnect: vaultBase.output(doneSchema),
  },
  /** Answers at once: the overview says when it has ended. */
  sync: vaultBase.output(doneSchema),
  tiktok: {
    import: vaultBase.input(importTikTokInput).output(z.object({ added: z.number() })),
  },
  x: {
    /** Answers the page at X where the owner lets this site in. */
    connect: vaultBase
      .errors({ NOT_FOUND: { message: "Paste your X app's client ID and secret first." } })
      .input(connectXInput)
      .output(z.object({ url: z.url() })),
    disconnect: vaultBase.output(doneSchema),
  },
};
