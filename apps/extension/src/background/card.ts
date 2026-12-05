import { browser } from "wxt/browser";

import type { Handed } from "../messages.ts";

let held: Handed | null = null;

export const takeHeld = () => {
  const taken = held;
  held = null;

  return taken;
};

export const offerCard = async (handed: Handed, windowId: number | undefined) => {
  held = handed;

  try {
    await browser.action.openPopup(windowId === undefined ? {} : { windowId });

    return true;
  } catch {
    held = null;

    return false;
  }
};
