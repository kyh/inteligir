import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import type { ExtensionRequest, WorkerAnswer } from "../messages.ts";
import { ownPagesListener } from "./listeners.ts";

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  mock.restoreAll();
});

const answersOf = () => {
  const answers: WorkerAnswer[] = [];

  const respond = (answer: WorkerAnswer) => {
    answers.push(answer);
  };

  return { answers, respond };
};

const SIGNED_OUT_STATUS = {
  account: null,
  signInUrl: "http://localhost:5174/app/sign-in",
} as const;

describe("the extension's own pages", () => {
  const asked: ExtensionRequest[] = [];

  const listener = ownPagesListener(async (request) => {
    asked.push(request);

    return SIGNED_OUT_STATUS;
  });

  const POPUP = { id: browser.runtime.id, url: browser.runtime.getURL("/popup.html") };

  beforeEach(() => {
    asked.length = 0;
  });

  it("are answered what they ask, once the answer is ready", async () => {
    const { answers, respond } = answersOf();
    assert.strictEqual(listener({ type: "status" }, POPUP, respond), true);
    await waitFor(() => {
      assert.deepStrictEqual(answers, [SIGNED_OUT_STATUS]);
    });
    assert.deepStrictEqual(asked, [{ type: "status" }]);
  });

  it("are answered a failure when the work behind the answer failed", async () => {
    const failing = ownPagesListener(async () => {
      await Promise.reject(new Error("storage is full"));

      return SIGNED_OUT_STATUS;
    });

    const { answers, respond } = answersOf();
    assert.strictEqual(failing({ type: "status" }, POPUP, respond), true);
    await waitFor(() => {
      assert.deepStrictEqual(answers, [{ kind: "refused", reason: "failed" }]);
    });
  });

  it("are the only senders it answers, and only with a message it parses", () => {
    const refused = [
      [{ ...POPUP, url: "https://example.test/article" }, { type: "status" }],
      [{ id: browser.runtime.id }, { type: "status" }],
      [
        { id: "another-extension", url: "chrome-extension://another-extension/popup.html" },
        { type: "status" },
      ],
      [{ id: "another-extension", url: POPUP.url }, { type: "status" }],
      [
        { ...POPUP, url: `chrome-extension://${browser.runtime.id}x/popup.html` },
        { type: "status" },
      ],
      [POPUP, { type: "save" }],
      [POPUP, { tabId: 1, type: "status" }],
      [POPUP, "status"],
      [POPUP, { type: "disconnect" }],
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
    assert.deepStrictEqual(asked, []);
  });
});
