import { browser } from "wxt/browser";

import type { Subject } from "../messages.ts";

let held: Subject | null = null;

export const takeHeld = () => {
  const taken = held;
  held = null;

  return taken;
};

export const offerCard = async (subject: Subject, windowId: number | undefined) => {
  held = subject;

  try {
    await browser.action.openPopup(windowId === undefined ? {} : { windowId });

    return true;
  } catch {
    held = null;

    return false;
  }
};
