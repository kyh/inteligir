import { browser } from "wxt/browser";

import { ACTION_TITLE } from "#/manifest.ts";
import type { Outcome } from "#/save-queue.ts";

const DONE_SHOWN_MS = 3000;

const show = async (tabId: number, text: string, title: string) => {
  // The tab may have closed since.
  await Promise.allSettled([
    browser.action.setBadgeText({ tabId, text }),
    browser.action.setTitle({ tabId, title }),
  ]);
};

const badgeOf = (outcome: Outcome) => {
  switch (outcome.kind) {
    case "saved": {
      return { text: "✓", title: outcome.created ? "Saved" : "Saved already" };
    }

    case "waiting": {
      return { text: "…", title: `Kept here, and sent when your site takes it. ${outcome.why}` };
    }

    case "not-connected": {
      return { text: "!", title: "Kept here until you connect your site" };
    }

    case "refused": {
      return { text: "!", title: `Couldn't save this. ${outcome.why}` };
    }

    default: {
      throw new Error(`unexpected ${String(outcome satisfies never)}`);
    }
  }
};

export const showSaving = async (tabId: number) => {
  await show(tabId, "↑", "Saving");
};

export const showOutcome = async (tabId: number, outcome: Outcome) => {
  const { text, title } = badgeOf(outcome);
  await show(tabId, text, title);

  if (outcome.kind === "saved") {
    setTimeout(() => {
      void show(tabId, "", ACTION_TITLE);
    }, DONE_SHOWN_MS);
  }
};
