import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { DEFAULT_PREFS } from "../messages.ts";
import type { Reply, WorkerHandlers } from "../messages.ts";
import { ownPagesListener } from "./listeners.ts";

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  mock.restoreAll();
});

const answersOf = () => {
  const answers: Reply[] = [];

  const respond = (answer: Reply) => {
    answers.push(answer);
  };

  return { answers, respond };
};

const SIGNED_OUT_STATUS = {
  account: null,
  signInUrl: "http://localhost:5174/app/sign-in",
} as const;

const NONE_HELD = { refused: [], waiting: 0 };

const handlersWith = (status: WorkerHandlers["status"]) =>
  ({
    discard: async () => NONE_HELD,
    file: async () => ({ kind: "refused", reason: "failed" }),
    fileShot: async () => ({ kind: "refused", reason: "failed" }),
    held: async () => ({ held: null }),
    outline: async () => ({ containers: [], tags: [] }),
    prefs: async () => DEFAULT_PREFS,
    retry: async () => NONE_HELD,
    save: async () => ({ kind: "refused", reason: "failed" }),
    saves: async () => NONE_HELD,
    selectArea: async () => ({ kind: "selecting" }),
    setPrefs: async () => DEFAULT_PREFS,
    shoot: async () => ({ kind: "refused", reason: "failed" }),
    status,
    suggest: async () => ({ parentId: null, tags: [] }),
  }) satisfies WorkerHandlers;

describe("the extension's own pages", () => {
  let statusAsks = 0;

  const listener = ownPagesListener(
    handlersWith(async () => {
      statusAsks += 1;

      return SIGNED_OUT_STATUS;
    }),
  );

  const POPUP = { id: browser.runtime.id, url: browser.runtime.getURL("/popup.html") };
  const STATUS = { input: {}, type: "status" };

  beforeEach(() => {
    statusAsks = 0;
  });

  it("are answered what they ask, once the answer is ready", async () => {
    const { answers, respond } = answersOf();
    assert.strictEqual(listener(STATUS, POPUP, respond), true);
    await waitFor(() => {
      assert.deepStrictEqual(answers, [{ answer: SIGNED_OUT_STATUS, kind: "answered" }]);
    });
    assert.strictEqual(statusAsks, 1);
  });

  it("are answered that the ask failed, in no ask's shape, when the work behind it failed", async () => {
    const failing = ownPagesListener(
      handlersWith(async () => {
        await Promise.reject(new Error("storage is full"));

        return SIGNED_OUT_STATUS;
      }),
    );

    const { answers, respond } = answersOf();
    assert.strictEqual(failing(STATUS, POPUP, respond), true);
    await waitFor(() => {
      assert.deepStrictEqual(answers, [{ kind: "failed" }]);
    });
  });

  it("are the only senders it answers, and only with a message it parses", () => {
    const refused = [
      [{ ...POPUP, url: "https://example.test/article" }, STATUS],
      [{ id: browser.runtime.id }, STATUS],
      [{ id: "another-extension", url: "chrome-extension://another-extension/popup.html" }, STATUS],
      [{ id: "another-extension", url: POPUP.url }, STATUS],
      [{ ...POPUP, url: `chrome-extension://${browser.runtime.id}x/popup.html` }, STATUS],
      [POPUP, { input: {}, type: "save" }],
      [POPUP, { input: { tabId: 1 }, type: "status" }],
      [POPUP, { type: "status" }],
      [POPUP, { input: {}, type: "toString" }],
      [POPUP, "status"],
      [POPUP, { input: {}, type: "disconnect" }],
    ] as const;

    const { answers, respond } = answersOf();

    for (const [sender, message] of refused) {
      assert.strictEqual(
        listener(message, sender, respond),
        false,
        JSON.stringify([sender, message]),
      );
    }

    assert.deepStrictEqual(answers, []);
    assert.strictEqual(statusAsks, 0);
  });
});
