import { browser } from "wxt/browser";

import type { Filing, Subject } from "../messages.ts";

export interface Handed {
  readonly subject: Subject;
  readonly draft: Filing | null;
}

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
