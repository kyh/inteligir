import { isContainerKind } from "@repo/contract/items/item-kind";
import { isWebUrl } from "@repo/contract/items/item-url";
import { LIBRARY_PAGE_PATH, SIGN_IN_PATH } from "@repo/contract/library-page";
import { browser } from "wxt/browser";
import type { Browser, PublicPath } from "wxt/browser";

import { NO_SUGGESTION, UNFILED } from "../messages.ts";
import type {
  Filing,
  HeldSaves,
  Outcome,
  Outline,
  Shot,
  Status,
  Subject,
  WorkerHandlers,
} from "../messages.ts";
import { badged, showOutcome, UNSAID } from "./badge.ts";
import type { Badged } from "./badge.ts";
import { offerCard, takeHeld } from "./card.ts";
import { captureTab, fetchCover, fetchPicture } from "./capture-tab.ts";
import { cloudOf } from "./cloud.ts";
import { cloudOrigin } from "./connection.ts";
import { ownPagesListener } from "./listeners.ts";
import { bytesOfDataUrl, CAPTURE_AREA_COMMAND, MENU_ITEMS, menuAction } from "./menus.ts";
import type { MenuContext, ShotKind } from "./menus.ts";
import { keepPrefs, readPrefs } from "./prefs.ts";
import { saveAddress, savePicture, saveTab } from "./save-page.ts";
import type { SaveDeps, TabFacts } from "./save-page.ts";
import { discardSave, heldSaves, retrySave, SEND_ALARM, sendQueued } from "./save-queue.ts";
import type { SendDeps } from "./save-queue.ts";
import { cloudSignIn, heldSignIn, saveSignIn, setsSession } from "./sign-in.ts";
import type { Session } from "./sign-in.ts";
import { pageSubject, pictureSubject, shotSubject } from "./subjects.ts";
import { suggestFiling } from "./suggest-filing.ts";
import { pickArea, shootArea, shootFull, shootVisible } from "./tab-shots.ts";

const WELCOME_PAGE = "/welcome.html" satisfies PublicPath;
const KEEP_AWAKE_MS = 5000;

const keepAwake = () => {
  void browser.runtime.getPlatformInfo();
};

const cloudFor = (session: Session) =>
  cloudOf(session, browser.runtime.getManifest().version, keepAwake);

const tabFacts = (tab: Browser.tabs.Tab) =>
  (tab.id === undefined
    ? null
    : { id: tab.id, title: tab.title, url: tab.url }) satisfies TabFacts | null;

const tabOf = async (tabId: number) => {
  try {
    return await browser.tabs.get(tabId);
  } catch {
    return null;
  }
};

const refused = (reason: "unsupported-page" | "no-capture" | "failed") =>
  ({ kind: "refused", reason }) satisfies Outcome;

const awake = async <T>(run: () => Promise<T>) => {
  const beat = setInterval(keepAwake, KEEP_AWAKE_MS);

  try {
    return await run();
  } finally {
    clearInterval(beat);
  }
};

const shotOf = async (tab: Browser.tabs.Tab, area: ShotKind) => {
  const facts = tabFacts(tab);

  if (facts === null) {
    return null;
  }

  const shotTab = { id: facts.id, windowId: tab.windowId };

  const bytes = await awake(async () => {
    switch (area) {
      case "visible": {
        return await shootVisible(shotTab);
      }

      case "full": {
        return await shootFull(shotTab);
      }

      case "area": {
        const answer = await pickArea(facts.id);

        switch (answer.kind) {
          case "picked": {
            return await shootArea(shotTab, answer.pick);
          }

          case "cancelled": {
            return;
          }

          case "unavailable": {
            return null;
          }

          default: {
            throw new Error(`unexpected ${String(answer satisfies never)}`);
          }
        }
      }

      default: {
        throw new Error(`unexpected ${String(area satisfies never)}`);
      }
    }
  });

  if (bytes === undefined || bytes === null) {
    return bytes;
  }

  return shotSubject(bytes, facts);
};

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

const NONE_HELD: HeldSaves = { refused: [], waiting: 0 };

const NO_OUTLINE: Outline = { containers: [], tags: [] };

const outlineFor = async (signIn: Awaited<ReturnType<typeof saveSignIn>>) => {
  if (signIn.kind !== "signed-in") {
    return NO_OUTLINE;
  }

  try {
    const outlined = await cloudFor(signIn.session).outline();

    return {
      containers: outlined.containers.flatMap((container) =>
        isContainerKind(container.kind)
          ? [
              {
                id: container.id,
                kind: container.kind,
                parentId: container.parentId,
                title: container.title,
              },
            ]
          : [],
      ),
      tags: outlined.tags.toSorted((a, b) => b.items - a.items).map((count) => count.tag),
    } satisfies Outline;
  } catch {
    return NO_OUTLINE;
  }
};

const shoot = async (tabId: number, area: "visible" | "full") => {
  const tab = await tabOf(tabId);
  const subject = tab === null ? null : await shotOf(tab, area);

  return (
    subject === null || subject === undefined
      ? { kind: "refused", reason: "no-capture" }
      : { kind: "shot", subject }
  ) satisfies Shot;
};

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

  const withBadge = async <T extends Badged>(tabId: number, run: () => Promise<T>) => {
    const result = await badged(tabId, run);

    if (result.kind === "saved") {
      void sendQueued(sendDeps);
    }

    return result;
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

  const held = async () => {
    const signIn = await heldSignIn(await origin());

    return signIn.kind === "signed-in" ? await heldSaves(signIn.session.email) : NONE_HELD;
  };

  const outline = async () => await outlineFor(await saveSignIn(await origin()));

  const suggest = async (subject: Subject) => {
    const signIn = await saveSignIn(await origin());

    return signIn.kind === "signed-in"
      ? await suggestFiling(saveDeps, cloudFor(signIn.session), subject)
      : NO_SUGGESTION;
  };

  const fileOf = async (subject: Subject, filing: Filing) => {
    switch (subject.kind) {
      case "page": {
        const tab = await tabOf(subject.tabId);
        const facts = tab === null ? null : tabFacts(tab);

        if (facts !== null && facts.url === subject.url) {
          return await saveTab(saveDeps, { filing, tab: facts });
        }

        return isWebUrl(subject.url)
          ? await saveAddress(saveDeps, subject.url, filing)
          : refused("unsupported-page");
      }

      case "address": {
        return isWebUrl(subject.url)
          ? await saveAddress(saveDeps, subject.url, filing)
          : refused("unsupported-page");
      }

      case "picture": {
        const bytes = await bytesOfDataUrl(subject.dataUrl);

        return bytes === null
          ? refused("failed")
          : await savePicture(saveDeps, {
              bytes,
              filing,
              name: () => subject.name,
              title: subject.title,
            });
      }

      default: {
        throw new Error(`unexpected ${String(subject satisfies never)}`);
      }
    }
  };

  const deliver = async (subject: Subject, windowId: number | undefined) => {
    const prefs = await readPrefs();

    if (prefs.askFirst && (await offerCard(subject, windowId))) {
      return UNSAID;
    }

    return await fileOf(subject, UNFILED);
  };

  const shootAndDeliver = async (tab: Browser.tabs.Tab, area: ShotKind) => {
    if (tab.id === undefined) {
      return;
    }

    if (area === "full") {
      await withBadge(tab.id, async () => {
        const subject = await shotOf(tab, area);

        return subject === null || subject === undefined
          ? refused("no-capture")
          : await deliver(subject, tab.windowId);
      });

      return;
    }

    const subject = await shotOf(tab, area);

    if (subject === undefined) {
      return;
    }

    if (subject === null) {
      await showOutcome(tab.id, refused("no-capture"));

      return;
    }

    await withBadge(tab.id, async () => await deliver(subject, tab.windowId));
  };

  const selectArea = async (tabId: number) => {
    const tab = await tabOf(tabId);

    if (tab !== null) {
      await shootAndDeliver(tab, "area");
    }
  };

  const handlers: WorkerHandlers = {
    discard: async ({ opId }) => {
      await discardSave(opId);

      return await held();
    },
    file: async ({ filing, subject }) =>
      await withBadge(subject.tabId, async () => await fileOf(subject, filing)),
    held: async () => await Promise.resolve({ held: takeHeld() }),
    outline,
    prefs: readPrefs,
    retry: async ({ opId }) => {
      await retrySave(opId);
      await sendQueued(sendDeps);

      return await held();
    },
    save: async ({ tabId }) => {
      const tab = await tabOf(tabId);
      const facts = tab === null ? null : tabFacts(tab);

      return facts === null
        ? refused("unsupported-page")
        : await withBadge(facts.id, async () => await saveTab(saveDeps, { tab: facts }));
    },
    saves: held,
    selectArea: async ({ tabId }) => {
      void selectArea(tabId);

      return await Promise.resolve({ kind: "selecting" });
    },
    setPrefs: keepPrefs,
    shoot: async ({ area, tabId }) => await shoot(tabId, area),
    status,
    suggest: async ({ subject }) => await suggest(subject),
  };

  const clicked = async (info: Browser.contextMenus.OnClickData, tab?: Browser.tabs.Tab) => {
    const facts = tab === undefined ? null : tabFacts(tab);

    if (tab === undefined || facts === null) {
      return;
    }

    const action = await menuAction(info);

    switch (action.kind) {
      case "page": {
        await withBadge(facts.id, async () => await deliver(pageSubject(facts), tab.windowId));

        return;
      }

      case "address": {
        await withBadge(
          facts.id,
          async () =>
            await deliver(
              { kind: "address", tabId: facts.id, title: "", url: action.url },
              tab.windowId,
            ),
        );

        return;
      }

      case "image": {
        await withBadge(facts.id, async () => {
          const bytes = await fetchPicture(action.url, facts.url ?? "");
          const picture = bytes === null ? null : pictureSubject(bytes, facts, action.url);

          return await deliver(
            picture ?? { kind: "address", tabId: facts.id, title: "", url: action.url },
            tab.windowId,
          );
        });

        return;
      }

      case "picture": {
        const picture = pictureSubject(action.bytes, facts, facts.url ?? "");

        if (picture === null) {
          await showOutcome(facts.id, refused("unsupported-page"));

          return;
        }

        await withBadge(facts.id, async () => await deliver(picture, tab.windowId));

        return;
      }

      case "shot": {
        await shootAndDeliver(tab, action.area);

        return;
      }

      case "unsupported": {
        await showOutcome(facts.id, refused("unsupported-page"));

        return;
      }

      default: {
        throw new Error(`unexpected ${String(action satisfies never)}`);
      }
    }
  };

  const commanded = async (command: string, tab?: Browser.tabs.Tab) => {
    if (command === CAPTURE_AREA_COMMAND && tab !== undefined) {
      await shootAndDeliver(tab, "area");
    }
  };

  const starting = async () => {
    await browser.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    const alarm = await browser.alarms.get(SEND_ALARM);

    if (alarm === undefined) {
      await sendQueued(sendDeps);
    }
  };

  // oxlint-disable-next-line typescript/strict-void-return -- a listener answers later by returning true, as the extension messaging docs say, which WXT's types declare void
  browser.runtime.onMessage.addListener(ownPagesListener(handlers));
  browser.contextMenus.onClicked.addListener((info, tab) => {
    void clicked(info, tab);
  });
  browser.commands.onCommand.addListener((command, tab) => {
    void commanded(command, tab);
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
