import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { deferred } from "@repo/contract/deferred";
import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it, mock } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { browser } from "wxt/browser";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { askWorker as ask } from "../messages.ts";
import type { Reply, Subject, WireRequest } from "../messages.ts";
import { offerCard } from "./card.ts";
import { forgetConnection, keepConnection } from "./connection.ts";
import { keepSave, queuedSaves, SEND_ALARM } from "./save-queue.ts";
import { KEPT, SESSION } from "./test-support/fake-cloud.test-utils.ts";
import { assertQueued } from "./test-support/queued.test-utils.ts";
import { startWorker } from "./worker.ts";

const WAITING = {
  id: "01900000-0000-7000-8000-000000000001",
  opId: "01900000-0000-7000-8000-0000000000a1",
  payload: {
    email: SESSION.email,
    title: "File over app",
    url: "https://example.test/file-over-app",
  },
  refused: null,
  savedAt: Date.UTC(2026, 10, 5, 12),
};

const SESSION_COOKIE: Browser.cookies.Cookie = {
  domain: "localhost",
  hostOnly: true,
  httpOnly: true,
  name: "better-auth.session_token",
  path: "/",
  sameSite: "lax",
  secure: false,
  session: false,
  storeId: "0",
  value: SESSION.bearer,
};

const jarHolds = (held: boolean) => {
  fakeBrowser.cookies.get = async (details: Browser.cookies.CookieDetails) =>
    held && details.name === SESSION_COOKIE.name && new URL(details.url).origin === SESSION.origin
      ? SESSION_COOKIE
      : null;
};

type JarListener = (change: Browser.cookies.CookieChangeInfo) => void;

const jarListeners: JarListener[] = [];

const jarTells = (cause: "explicit" | "overwrite") => {
  for (const listener of jarListeners) {
    listener({ cause, cookie: SESSION_COOKIE, removed: cause === "overwrite" });
  }
};

const GET_SESSION = "/api/auth/get-session";
const SAVE_LINK = "/v1/rpc/library/items/saveLink";

const FULL = "Your library is full.";
const NONE_HELD = { refused: [], waiting: 0 };

const refusesFull = () =>
  Response.json(
    {
      json: { code: "QUOTA", data: { bytesCap: 1, bytesUsed: 1 }, defined: true, message: FULL },
    },
    { status: 507 },
  );

const lands = () =>
  Response.json({ json: { created: true, item: { fields: { title: "File over app" } } } });

const cloudAnswers = (saveLink?: () => Response) => {
  const asked: string[] = [];
  const bearers: (string | null)[] = [];
  network.use(
    http.all("*", ({ request }) => {
      const { pathname } = new URL(request.url);
      asked.push(pathname);
      bearers.push(request.headers.get("authorization"));

      if (pathname === GET_SESSION) {
        return Response.json({
          session: { id: "session-1" },
          user: { email: SESSION.email, id: "reader" },
        });
      }

      if (pathname === SAVE_LINK && saveLink !== undefined) {
        return saveLink();
      }

      return HttpResponse.error();
    }),
  );

  return { asked, bearers };
};

const alarmStands = async () => {
  const alarm = await browser.alarms.get(SEND_ALARM);

  return alarm !== undefined;
};

beforeEach(async () => {
  fakeBrowser.reset();
  mock.method(browser.runtime, "getManifest", () => ({
    manifest_version: 3,
    name: "Inteligir",
    version: "0.6.0",
  }));
  mock.method(browser.contextMenus.onClicked, "addListener", () => {});
  mock.method(browser.commands.onCommand, "addListener", () => {});
  jarListeners.length = 0;
  mock.method(browser.cookies.onChanged, "addListener", (listener: JarListener) => {
    jarListeners.push(listener);
  });
  mock.method(browser.storage.local, "setAccessLevel", async () => {});
  await keepConnection(KEPT);
});

afterEach(() => {
  mock.restoreAll();
});

const network = setupServer();

before(() => {
  network.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  network.resetHandlers();
});

after(() => {
  network.close();
});

const PAGE = { id: browser.runtime.id, url: browser.runtime.getURL("/welcome.html") };

beforeEach(() => {
  mock.method(browser.runtime, "sendMessage", async (message: WireRequest) => {
    const answered = deferred<Reply>();
    void fakeBrowser.runtime.onMessage.trigger(message, PAGE, (reply: Reply) => {
      answered.resolve(reply);
    });

    return await answered.promise;
  });
});

const leadOn = async (tabId: number | null) => {
  const { lead } = await ask("open", { tabId });

  return lead;
};

const heldOnOpening = async () => {
  const { held } = await ask("open", { tabId: null });

  return held;
};

const prefsOnOpening = async () => {
  const { prefs } = await ask("open", { tabId: null });

  return prefs;
};

const ARTICLE = "https://example.test/file-over-app";

const tabAt = async (url: string) => {
  const { id } = await browser.tabs.create({ url });
  assert.ok(id !== undefined);

  return id;
};

const NO_OUTLINE = { containers: [], tags: [] };

describe("the worker", () => {
  it("sends what waited as it starts where no alarm stands, under the browser's session, and holds the alarm for a call the cloud left unanswered", async () => {
    jarHolds(true);
    await keepSave(WAITING);
    const { asked, bearers } = cloudAnswers();
    startWorker({ storeBuild: false });
    await waitFor(async () => {
      assert.strictEqual(await alarmStands(), true);
    });
    assert.deepStrictEqual(asked, [GET_SESSION, SAVE_LINK]);
    assert.strictEqual(bearers[1], `Bearer ${SESSION.bearer}`);
    await assertQueued({});
  });

  it("leaves what waits to the alarm where one stands, which sends it in one pass", async () => {
    jarHolds(true);
    await keepSave(WAITING);
    await browser.alarms.create(SEND_ALARM, { periodInMinutes: 0.5 });
    const { asked } = cloudAnswers();
    startWorker({ storeBuild: false });
    await ask("status");
    assert.deepStrictEqual(asked, [GET_SESSION]);
    await fakeBrowser.alarms.onAlarm.trigger({
      name: SEND_ALARM,
      persistAcrossSessions: true,
      scheduledTime: Date.now(),
    });
    await waitFor(() => {
      assert.deepStrictEqual(asked, [GET_SESSION, GET_SESSION, SAVE_LINK]);
    });
  });

  it("sends a save that waited for its account as the site signs it in, told by the jar's cookie", async () => {
    jarHolds(false);
    await keepSave(WAITING);
    const { asked } = cloudAnswers();
    startWorker({ storeBuild: false });
    await ask("status");
    assert.deepStrictEqual(asked, []);
    assert.strictEqual(await alarmStands(), false);
    jarHolds(true);
    jarTells("overwrite");
    await ask("status");
    assert.deepStrictEqual(asked, [GET_SESSION]);
    jarTells("explicit");
    await waitFor(() => {
      assert.deepStrictEqual(asked, [GET_SESSION, GET_SESSION, SAVE_LINK]);
    });
  });

  it("says whose library this browser saves to, as the site's session reads, and where to sign in", async () => {
    jarHolds(true);
    cloudAnswers();
    startWorker({ storeBuild: false });
    assert.deepStrictEqual(await ask("status"), {
      account: { email: SESSION.email, libraryUrl: `${SESSION.origin}/library` },
      signInUrl: `${SESSION.origin}/app/sign-in`,
    });
  });

  it("is signed out once the site signed out, which leaves no session in the jar, and asks nobody", async () => {
    jarHolds(false);
    const { asked } = cloudAnswers();
    startWorker({ storeBuild: false });
    assert.deepStrictEqual(await ask("status"), {
      account: null,
      signInUrl: `${SESSION.origin}/app/sign-in`,
    });
    assert.deepStrictEqual(asked, []);
  });

  it("sends a store build to the production site's sign-in", async () => {
    jarHolds(false);
    cloudAnswers();
    startWorker({ storeBuild: true });
    assert.deepStrictEqual(await ask("status"), {
      account: null,
      signInUrl: "https://www.inteligir.com/app/sign-in",
    });
  });

  it("has no sign-out of its own: the site's signs it out, and what waits stays", async () => {
    jarHolds(false);
    await keepSave(WAITING);
    cloudAnswers();
    startWorker({ storeBuild: false });
    assert.deepStrictEqual(
      await fakeBrowser.runtime.onMessage.trigger({ type: "disconnect" }, PAGE, () => {}),
      [false],
    );
    await assertQueued({});
  });

  it("keeps a save the library refused for its popup, and sends it again as the popup asks", async () => {
    jarHolds(true);
    await keepSave(WAITING);
    let answer = refusesFull;
    const { asked } = cloudAnswers(() => answer());
    startWorker({ storeBuild: false });

    const parked = {
      refused: [{ message: FULL, name: "File over app", opId: WAITING.opId }],
      waiting: 0,
    };

    await waitFor(async () => {
      assert.deepStrictEqual(await heldOnOpening(), parked);
    });
    assert.deepStrictEqual(await ask("retry", { opId: WAITING.opId }), parked);
    answer = lands;
    assert.deepStrictEqual(await ask("retry", { opId: WAITING.opId }), NONE_HELD);
    assert.strictEqual(asked.filter((pathname) => pathname === SAVE_LINK).length, 3);
    assert.deepStrictEqual(await queuedSaves(), []);
  });

  it("lets a refused save go as the popup asks, and lists none to a browser signed out", async () => {
    jarHolds(true);
    await keepSave(WAITING);
    cloudAnswers(refusesFull);
    startWorker({ storeBuild: false });
    await waitFor(async () => {
      const { refused } = await heldOnOpening();
      assert.strictEqual(refused.length, 1);
    });
    jarHolds(false);
    assert.deepStrictEqual(await heldOnOpening(), NONE_HELD);
    jarHolds(true);
    assert.deepStrictEqual(await ask("discard", { opId: WAITING.opId }), NONE_HELD);
    assert.deepStrictEqual(await queuedSaves(), []);
  });

  it("asks for a folder, tags and a note before saving until the popup turns that off", async () => {
    startWorker({ storeBuild: false });
    assert.deepStrictEqual(await prefsOnOpening(), { askFirst: true, folderId: null });
    assert.deepStrictEqual(await ask("setPrefs", { askFirst: false }), {
      askFirst: false,
      folderId: null,
    });
    assert.deepStrictEqual(await prefsOnOpening(), { askFirst: false, folderId: null });
  });

  it("keeps each setting the popup changes, whichever of its parts changed it first", async () => {
    startWorker({ storeBuild: false });
    await Promise.all([ask("setPrefs", { askFirst: false }), ask("setPrefs", { folderId: "f-1" })]);
    assert.deepStrictEqual(await prefsOnOpening(), { askFirst: false, folderId: "f-1" });
    await ask("setPrefs", { askFirst: true });
    assert.deepStrictEqual(await prefsOnOpening(), { askFirst: true, folderId: "f-1" });
  });
});

describe("the popup's opening", () => {
  it("opens on the sign-in line, not a card, for a browser signed in to no account", async () => {
    await forgetConnection();
    jarHolds(false);
    cloudAnswers();
    startWorker({ storeBuild: false });
    const tabId = await tabAt(ARTICLE);
    assert.deepStrictEqual(await ask("open", { tabId }), {
      held: NONE_HELD,
      lead: { kind: "said", outcome: { kind: "refused", reason: "not-connected" }, tabId },
      prefs: { askFirst: true, folderId: null },
      status: { account: null, signInUrl: `${SESSION.origin}/app/sign-in` },
    });
  });

  it("opens the card on the tab's page for an account signed out on the site, whose save waits for its sign-in", async () => {
    jarHolds(false);
    cloudAnswers();
    startWorker({ storeBuild: false });
    const tabId = await tabAt(ARTICLE);
    const page = { kind: "page", tabId, title: "", url: ARTICLE };
    assert.deepStrictEqual(await leadOn(tabId), {
      draft: null,
      kind: "card",
      outline: NO_OUTLINE,
      page,
      subject: page,
    });
  });

  it("asks the site whose session it is before reading the saves held for that account", async () => {
    jarHolds(true);
    await keepSave(WAITING);
    await browser.alarms.create(SEND_ALARM, { periodInMinutes: 0.5 });
    await forgetConnection();
    const { asked } = cloudAnswers();
    startWorker({ storeBuild: false });
    const tabId = await tabAt(ARTICLE);
    const opened = await ask("open", { tabId });
    assert.deepStrictEqual(opened.held, { refused: [], waiting: 1 });
    assert.deepStrictEqual(opened.status?.account?.email, SESSION.email);
    assert.strictEqual(opened.lead.kind, "card");
    assert.strictEqual(asked[0], GET_SESSION);
  });

  it("opens the card on what a right-click or a drag handed it, with the tab's page beside it only on that tab", async () => {
    jarHolds(true);
    cloudAnswers();
    mock.method(browser.action, "openPopup", async () => {});
    startWorker({ storeBuild: false });
    const tabId = await tabAt(ARTICLE);
    const elsewhere = await tabAt("https://example.test/elsewhere");
    const page = { kind: "page", tabId, title: "", url: ARTICLE };

    const link: Subject = {
      kind: "address",
      tabId,
      title: "",
      url: "https://example.test/linked",
    };

    assert.ok(await offerCard({ draft: null, subject: link }, undefined));
    assert.deepStrictEqual(await leadOn(tabId), {
      draft: null,
      kind: "card",
      outline: NO_OUTLINE,
      page,
      subject: link,
    });
    assert.ok(await offerCard({ draft: null, subject: link }, undefined));
    assert.partialDeepStrictEqual(await leadOn(elsewhere), {
      page: null,
      subject: link,
    });
    assert.partialDeepStrictEqual(await leadOn(tabId), { subject: page });
  });

  it("says a page no save takes, or no tab, can't be saved, and opens no card for it", async () => {
    jarHolds(true);
    cloudAnswers();
    startWorker({ storeBuild: false });
    const tabId = await tabAt("chrome://settings");
    const unsupported = { kind: "refused", reason: "unsupported-page" };
    assert.deepStrictEqual(await leadOn(tabId), {
      kind: "said",
      outcome: unsupported,
      tabId,
    });
    await ask("setPrefs", { askFirst: false });
    assert.deepStrictEqual(await leadOn(null), {
      kind: "said",
      outcome: unsupported,
      tabId: null,
    });
  });

  it("opens the card an area hands back with the folder, tags and note the card had before the drag", async () => {
    jarHolds(true);
    cloudAnswers();
    mock.method(browser.action, "openPopup", async () => {});
    startWorker({ storeBuild: false });
    const tabId = await tabAt(ARTICLE);
    const draft = { note: "for the essay", parentId: "f-1", tags: ["essays"] };

    const shot: Subject = {
      dataUrl: "data:image/png;base64,iVBORw0KGgo=",
      kind: "picture",
      name: "shot.png",
      source: "area",
      tabId,
      title: "Screenshot of File over app",
    };

    assert.ok(await offerCard({ draft, subject: shot }, undefined));
    assert.partialDeepStrictEqual(await leadOn(tabId), { draft, kind: "card", subject: shot });
  });
});
