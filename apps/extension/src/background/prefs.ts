import { browser } from "wxt/browser";
import { z } from "zod";

import { ASK_FIRST_OFF } from "../messages.ts";
import type { Prefs } from "../messages.ts";

const PREFS_KEY = "prefs";

const keptSchema = z.object({
  askFirst: z.boolean(),
  folderId: z.string().min(1).nullable(),
});

export const readPrefs = async () => {
  const held = await browser.storage.local.get(PREFS_KEY);
  const parsed = keptSchema.safeParse(held[PREFS_KEY]);

  return (parsed.success ? parsed.data : ASK_FIRST_OFF) satisfies Prefs;
};

export const keepPrefs = async (prefs: Prefs) => {
  await browser.storage.local.set({ [PREFS_KEY]: prefs });

  return prefs;
};
