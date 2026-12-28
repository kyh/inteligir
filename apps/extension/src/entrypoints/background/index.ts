import { browser } from "wxt/browser";
import type { Browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";

import { readConnection } from "#/lib/connection.ts";
import type { Outcome } from "#/lib/save-queue.ts";
import { save, SEND_ALARM, sendHeld } from "#/lib/save-queue.ts";
import { showOutcome, showSaving } from "./badge.ts";
import { captureTab } from "./capture-tab.ts";

const KEEP_AWAKE_MS = 20_000;

const SAVE_PAGE = "save-page";
const SAVE_LINK = "save-link";

const isWebUrl = (url: string | undefined) => url !== undefined && /^https?:\/\//u.test(url);

// WARNING: the browser ends a worker after 30 idle seconds, and waiting for an answer counts as idle.
const awake = async <T>(run: () => Promise<T>) => {
  const beat = setInterval(() => {
    void browser.runtime.getPlatformInfo();
  }, KEEP_AWAKE_MS);

  try {
    return await run();
  } finally {
    clearInterval(beat);
  }
};

const saving = async (tabId: number, run: () => Promise<Outcome>) => {
  await showSaving(tabId);
  const outcome = await awake(run);
  await showOutcome(tabId, outcome);

  if (outcome.kind === "not-connected") {
    await browser.runtime.openOptionsPage();
  }
};

const saveTab = async ({ id, title = "", url = "" }: Browser.tabs.Tab) => {
  if (id === undefined) {
    return;
  }

  if (!isWebUrl(url)) {
    await showOutcome(id, { kind: "refused", why: "Only web pages can be saved." });

    return;
  }

  await saving(id, async () => await save((await captureTab(id)) ?? { html: null, title, url }));
};

const menuClicked = async (
  { linkUrl = "", menuItemId }: Pick<Browser.contextMenus.OnClickData, "linkUrl" | "menuItemId">,
  tab: Browser.tabs.Tab,
) => {
  if (menuItemId === SAVE_PAGE) {
    await saveTab(tab);
  } else if (tab.id !== undefined && isWebUrl(linkUrl)) {
    await saving(tab.id, async () => await save({ html: null, title: "", url: linkUrl }));
  }
};

const installed = async () => {
  await browser.contextMenus.removeAll();
  const { ContextType } = browser.contextMenus;

  browser.contextMenus.create({
    contexts: [ContextType.PAGE],
    id: SAVE_PAGE,
    title: "Save page",
  });

  browser.contextMenus.create({
    contexts: [ContextType.LINK],
    id: SAVE_LINK,
    title: "Save link",
  });

  if ((await readConnection()) === null) {
    await browser.runtime.openOptionsPage();
  }
};

const start = () => {
  browser.action.onClicked.addListener((tab) => {
    void saveTab(tab);
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (tab !== undefined) {
      void menuClicked(info, tab);
    }
  });

  browser.alarms.onAlarm.addListener(({ name }) => {
    if (name === SEND_ALARM) {
      void awake(sendHeld);
    }
  });

  browser.runtime.onInstalled.addListener(() => {
    void installed();
  });
};

export default defineBackground({ main: start, type: "module" });
