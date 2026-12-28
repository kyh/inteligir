import { browser } from "wxt/browser";
import type { PublicPath } from "wxt/browser";

import { capturedPageSchema } from "#/capture/captured-page.ts";

const CAPTURE_SCRIPT = "/capture.js" satisfies PublicPath;

/** The page as the tab shows it, or null where the browser lets no extension read. */
export const captureTab = async (tabId: number) => {
  try {
    const [frame] = await browser.scripting.executeScript({
      files: [CAPTURE_SCRIPT],
      target: { tabId },
    });

    const parsed = capturedPageSchema.safeParse(frame?.result);

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};
