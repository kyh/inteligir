import { serialLock } from "@repo/client/serial-lock";
import { browser } from "wxt/browser";

import { DEFAULT_PREFS, prefsSchema } from "../messages.ts";
import type { Prefs, PrefsPatch } from "../messages.ts";

const PREFS_KEY = "prefs";

export const readPrefs = async () => {
  const held = await browser.storage.local.get(PREFS_KEY);
  const parsed = prefsSchema.safeParse(held[PREFS_KEY]);

  return parsed.success ? parsed.data : DEFAULT_PREFS;
};

const writing = serialLock();

export const keepPrefs = async (patch: PrefsPatch) =>
  await writing(async () => {
    const prefs: Prefs = { ...(await readPrefs()), ...patch };
    await browser.storage.local.set({ [PREFS_KEY]: prefs });

    return prefs;
  });
