import { z } from "zod";

import { protectedBase } from "../base.ts";

export const vaultBase = protectedBase.errors({
  /** The call itself can't be done; the message says why, in words for whoever asked. */
  UNPROCESSABLE_CONTENT: { message: "The vault couldn't take that." },
});

export const doneSchema = z.object({ done: z.literal(true) });
