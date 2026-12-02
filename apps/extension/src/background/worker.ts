import { LIBRARY_PAGE_PATH, SIGN_IN_PATH } from "@repo/contract/library-page";
import { browser } from "wxt/browser";
import type { Browser, PublicPath } from "wxt/browser";

import type { ExtensionRequest, HeldSaves, Outcome, Status, WorkerAnswer } from "../messages.ts";
import { showOutcome, showSaving } from "./badge.ts";
import { captureTab, fetchCover } from "./capture-tab.ts";
import { cloudOf } from "./cloud.ts";
import { cloudOrigin } from "./connection.ts";
import { ownPagesListener } from "./listeners.ts";
import { MENU_ITEMS, menuAction } from "./menus.ts";
import type { MenuContext } from "./menus.ts";
import { saveAddress, savePicture, saveTab } from "./save-page.ts";
import type { SaveDeps, TabFacts } from "./save-page.ts";
import { discardSave, heldSaves, retrySave, SEND_ALARM, sendQueued } from "./save-queue.ts";
import type { SendDeps } from "./save-queue.ts";
import { cloudSignIn, heldSignIn, saveSignIn, setsSession } from "./sign-in.ts";
import type { Session } from "./sign-in.ts";

const WELCOME_PAGE = "/welcome.html" satisfies PublicPath;

const keepAwake = () => {
  void browser.runtime.getPlatformInfo();
};

const cloudFor = (session: Session) =>
  cloudOf(session, browser.runtime.getManifest().version, keepAwake);

const tabFacts = (tab: Browser.tabs.Tab) =>
  (tab.id === undefined
    ? null
    : { id: tab.id, title: tab.title, url: tab.url }) satisfies TabFacts | null;

const contextType = (context: MenuContext) => {
  switch (context) {
    case "page": {
      return browser.contextMenus.ContextType.PAGE;
    }

    case "link": {
      return browser.contextMenus.ContextType.LINK;
    }

    case "image": {
      return browser.contextMenus.ContextType.IMAGE;
    }

    default: {
      throw new Error(`unexpected ${String(context satisfies never)}`);
    }
  }
};

const installed = async (reason: string) => {
  await browser.contextMenus.removeAll();

  for (const item of MENU_ITEMS) {
    browser.contextMenus.create({
      contexts: [contextType(item.context)],
      id: item.id,
      title: item.title,
    });
  }

  if (reason === "install") {
    await browser.tabs.create({ url: browser.runtime.getURL(WELCOME_PAGE) });
  }
};

export interface WorkerBuild {
  readonly storeBuild: boolean;
}

export const startWorker = ({ storeBuild }: WorkerBuild) => {
  const origin = async () => await cloudOrigin(storeBuild);

  const saveDeps: SaveDeps = {
    capture: captureTab,
    cloud: cloudFor,
    fetchCover,
    newBlockId: () => crypto.randomUUID(),
    now: () => Date.now(),
    randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),
    signIn: async () => await saveSignIn(await origin()),
  };

  const sendDeps: SendDeps = {
    cloud: cloudFor,
    signIn: async () => await cloudSignIn(await origin()),
  };

  const withBadge = async (tabId: number, run: () => Promise<Outcome>) => {
    await showSaving(tabId);
    const outcome = await run();
    await showOutcome(tabId, outcome);

    if (outcome.kind === "saved") {
      void sendQueued(sendDeps);
    }

    return outcome;
  };

  const status = async () => {
    const at = await origin();
    const signIn = (await cloudSignIn(at)) ?? (await heldSignIn(at));

    return {
      account:
        signIn.kind === "signed-in"
          ? { email: signIn.session.email, libraryUrl: `${at}${LIBRARY_PAGE_PATH}` }
          : null,
      signInUrl: `${at}${SIGN_IN_PATH}`,
    } satisfies Status;
  };

  const NONE_HELD: HeldSaves = { refused: [], waiting: 0 };

  const held = async () => {
    const signIn = await heldSignIn(await origin());

    return signIn.kind === "signed-in" ? await heldSaves(signIn.session.email) : NONE_HELD;
  };

  const answer = async (request: ExtensionRequest) => {
    switch (request.type) {
      case "save": {
        let tab: Browser.tabs.Tab;

        try {
          tab = await browser.tabs.get(request.tabId);
        } catch {
          return { kind: "refused", reason: "unsupported-page" } satisfies WorkerAnswer;
        }

        const facts = tabFacts(tab);

        if (facts === null) {
          return { kind: "refused", reason: "unsupported-page" } satisfies WorkerAnswer;
        }

        return await withBadge(facts.id, async () => await saveTab(saveDeps, { tab: facts }));
      }

      case "status": {
        return await status();
      }

      case "saves": {
        return await held();
      }

      case "retry": {
        await retrySave(request.opId);
        await sendQueued(sendDeps);

        return await held();
      }

      case "discard": {
        await discardSave(request.opId);

        return await held();
      }

      default: {
        throw new Error(`unexpected ${String(request satisfies never)}`);
      }
    }
  };

  const clicked = async (info: Browser.contextMenus.OnClickData, tab?: Browser.tabs.Tab) => {
    const facts = tab === undefined ? null : tabFacts(tab);

    if (facts === null) {
      return;
    }

    const action = await menuAction(info);
    await withBadge(facts.id, async () => {
      switch (action.kind) {
        case "page": {
          return await saveTab(saveDeps, { tab: facts });
        }

        case "address": {
          return await saveAddress(saveDeps, action.url);
        }

        case "picture": {
          return await savePicture(saveDeps, { bytes: action.bytes, pageUrl: facts.url ?? "" });
        }

        case "unsupported": {
          return { kind: "refused", reason: "unsupported-page" };
        }

        default: {
          throw new Error(`unexpected ${String(action satisfies never)}`);
        }
      }
    });
  };

  const starting = async () => {
    await browser.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    const alarm = await browser.alarms.get(SEND_ALARM);

    if (alarm === undefined) {
      await sendQueued(sendDeps);
    }
  };

  // oxlint-disable-next-line typescript/strict-void-return -- a listener answers later by returning true, as the extension messaging docs say, which WXT's types declare void
  browser.runtime.onMessage.addListener(ownPagesListener(answer));
  browser.contextMenus.onClicked.addListener((info, tab) => {
    void clicked(info, tab);
  });
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === SEND_ALARM) {
      void sendQueued(sendDeps);
    }
  });
  browser.cookies.onChanged.addListener((change) => {
    if (setsSession(change)) {
      void sendQueued(sendDeps);
    }
  });
  browser.runtime.onInstalled.addListener((details) => {
    void installed(details.reason);
  });
  // oxlint-disable-next-line no-empty-function -- a listener is what wakes the worker at browser start
  browser.runtime.onStartup.addListener(() => {});
  void starting();
};
