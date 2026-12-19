import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { setImmediate as turn } from "node:timers/promises";

import { followWorkspaceAddress, guardLeaves, workspaceGoes } from "./workspace-history.ts";

type EntryState = { readonly workspaceIndex: number } | null;

interface Entry {
  readonly href: string;
  readonly state: EntryState;
}

const FILE = "01a0f4c2-c400-78d9-a955-7935ec13d6d5";

const fakeBrowser = (start: string) => {
  const entries: Entry[] = [{ href: start, state: null }];
  let at = 0;
  const popListeners = new Set<() => void>();

  const current = () => entries[at] ?? { href: start, state: null };

  const location = {
    get pathname() {
      return new URL(current().href, "https://x.test").pathname;
    },
    get search() {
      return new URL(current().href, "https://x.test").search;
    },
  };

  const popTo = (index: number) => {
    at = Math.min(entries.length - 1, Math.max(0, index));

    for (const listener of popListeners) {
      listener();
    }
  };

  const history = {
    get state() {
      return current().state;
    },
    go: (delta: number) => {
      queueMicrotask(() => {
        popTo(at + delta);
      });
    },
    pushState: (state: EntryState, _unused: string, href: string) => {
      entries.splice(at + 1);
      entries.push({ href, state });
      at = entries.length - 1;
    },
    replaceState: (state: EntryState, _unused: string, href: string) => {
      entries[at] = { href, state };
    },
  };

  return {
    back: () => {
      popTo(at - 1);
    },
    forward: () => {
      popTo(at + 1);
    },
    hrefs: () => ({ at, hrefs: entries.map((entry) => entry.href) }),
    window: {
      addEventListener: (_type: "popstate", listener: () => void) => {
        popListeners.add(listener);
      },
      history,
      location,
      removeEventListener: (_type: "popstate", listener: () => void) => {
        popListeners.delete(listener);
      },
    },
  };
};

const settled = async () => {
  for (let step = 0; step < 5; step += 1) {
    await turn();
  }
};

let browser = fakeBrowser("/workspace");
let stop = () => {};
const answers: boolean[] = [];
let asked = 0;
let typing = false;

beforeEach(() => {
  browser = fakeBrowser("/workspace");
  Object.assign(globalThis, { window: browser.window });
  answers.length = 0;
  asked = 0;
  typing = false;

  const unfollow = followWorkspaceAddress(() => {
    workspaceGoes.now();
  });

  const release = guardLeaves({
    holdsWork: () => typing,
    mayLeave: async () => {
      if (!typing) {
        return true;
      }

      asked += 1;

      return await Promise.resolve(answers.shift() ?? false);
    },
  });

  stop = () => {
    release();
    unfollow();
  };
});

afterEach(() => {
  stop();
});

describe("the tab's history over an open file with unsaved typing", () => {
  it("leaves by Back to the entry Back named, so Back again goes further back and Forward reopens the file", async () => {
    workspaceGoes.openFile(FILE);
    await settled();
    typing = true;
    assert.deepStrictEqual(browser.hrefs(), {
      at: 1,
      hrefs: ["/workspace", `/workspace?file=${FILE}`],
    });

    answers.push(true);
    browser.back();
    await settled();

    assert.strictEqual(asked, 1);
    assert.deepStrictEqual(browser.hrefs(), {
      at: 0,
      hrefs: ["/workspace", `/workspace?file=${FILE}`],
    });
    assert.strictEqual(workspaceGoes.now().openFile, null);

    typing = false;
    browser.forward();
    await settled();
    assert.strictEqual(workspaceGoes.now().openFile, FILE);
  });

  it("stays on the file when the person stays, with no entry added past it", async () => {
    workspaceGoes.openFile(FILE);
    await settled();
    typing = true;

    answers.push(false);
    browser.back();
    await settled();

    assert.strictEqual(asked, 1);
    assert.deepStrictEqual(browser.hrefs(), {
      at: 1,
      hrefs: ["/workspace", `/workspace?file=${FILE}`],
    });
    assert.strictEqual(workspaceGoes.now().openFile, FILE);
  });

  it("keeps the address on the file while the ask stands", async () => {
    workspaceGoes.openFile(FILE);
    await settled();
    typing = true;

    browser.back();
    assert.strictEqual(workspaceGoes.now().openFile, FILE);
    await settled();
    assert.strictEqual(workspaceGoes.now().openFile, FILE);
  });

  it("stays on the file after Forward past it is refused, with the entry past it kept", async () => {
    workspaceGoes.openFile(FILE);
    await settled();
    workspaceGoes.closeFile({ unasked: true });
    browser.back();
    await settled();
    assert.strictEqual(workspaceGoes.now().openFile, FILE);

    typing = true;
    answers.push(false);
    browser.forward();
    await settled();

    assert.deepStrictEqual(browser.hrefs(), {
      at: 1,
      hrefs: ["/workspace", `/workspace?file=${FILE}`, "/workspace"],
    });
    assert.strictEqual(workspaceGoes.now().openFile, FILE);
  });

  it("puts an entry with no index back by a push, then leaves by another", async () => {
    browser.window.history.pushState(null, "", `/workspace?file=${FILE}`);
    assert.strictEqual(workspaceGoes.now().openFile, FILE);
    typing = true;

    answers.push(true);
    browser.back();
    await settled();

    assert.strictEqual(asked, 1);
    assert.deepStrictEqual(browser.hrefs(), {
      at: 2,
      hrefs: ["/workspace", `/workspace?file=${FILE}`, "/workspace"],
    });
    assert.strictEqual(workspaceGoes.now().openFile, null);
  });

  it("asks nothing for a pop that keeps the file", async () => {
    workspaceGoes.openFile(FILE);
    await settled();
    workspaceGoes.openSettings();
    await settled();
    typing = true;
    browser.back();
    await settled();

    assert.strictEqual(asked, 0);
    assert.strictEqual(workspaceGoes.now().openFile, FILE);
  });
});
