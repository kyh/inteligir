import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { browser } from "wxt/browser";

import { askWorker, DEFAULT_PREFS } from "./messages.ts";
import type { Reply, WireRequest } from "./messages.ts";

afterEach(() => {
  mock.restoreAll();
});

const workerReplies = (reply: () => Promise<Reply>) => {
  const sent: WireRequest[] = [];
  mock.method(browser.runtime, "sendMessage", async (message: WireRequest) => {
    sent.push(message);

    return await reply();
  });

  return sent;
};

const PREFS = { askFirst: false, folderId: "folder-1" };

describe("an ask of the worker", () => {
  it("sends its type and input, and reads the answer in its own shape", async () => {
    const sent = workerReplies(async () => ({ answer: PREFS, kind: "answered" }));
    assert.deepStrictEqual(await askWorker("setPrefs", { askFirst: false }), PREFS);
    assert.deepStrictEqual(await askWorker("selectArea", { draft: null, tabId: 3 }), null);
    assert.deepStrictEqual(sent, [
      { input: { askFirst: false }, type: "setPrefs" },
      { input: { draft: null, tabId: 3 }, type: "selectArea" },
    ]);
  });

  it("reads as its own unread answer when the worker failed, answered another ask's shape or is gone", async () => {
    workerReplies(async () => ({ kind: "failed" }));
    assert.deepStrictEqual(await askWorker("open", { tabId: 1 }), {
      held: { refused: [], waiting: 0 },
      lead: { kind: "said", outcome: { kind: "refused", reason: "failed" }, tabId: null },
      prefs: DEFAULT_PREFS,
      status: null,
    });
    mock.restoreAll();
    workerReplies(async () => ({
      answer: { kind: "refused", reason: "failed" },
      kind: "answered",
    }));
    assert.deepStrictEqual(await askWorker("status"), null);
    assert.deepStrictEqual(await askWorker("setPrefs", {}), null);
    mock.restoreAll();
    workerReplies(
      async () => await Promise.reject<Reply>(new Error("Receiving end does not exist.")),
    );
    assert.deepStrictEqual(await askWorker("status"), null);
  });
});
