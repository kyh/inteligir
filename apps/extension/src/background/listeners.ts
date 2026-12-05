import { browser } from "wxt/browser";
import type { Browser } from "wxt/browser";

import { answererOf, wireRequestSchema } from "../messages.ts";
import type { Reply, WorkerHandlers } from "../messages.ts";

const fromOwnPages = (sender: Browser.runtime.MessageSender) =>
  sender.id === browser.runtime.id && sender.url?.startsWith(browser.runtime.getURL("/")) === true;

type MessageListener = Parameters<typeof browser.runtime.onMessage.addListener>[0];

export const ownPagesListener = (handlers: WorkerHandlers) =>
  ((message, sender, sendResponse) => {
    if (!fromOwnPages(sender)) {
      return false;
    }

    const request = wireRequestSchema.safeParse(message);
    const answer = request.success ? answererOf(handlers, request.data) : null;

    if (answer === null) {
      return false;
    }

    void (async () => {
      let reply: Reply;

      try {
        reply = { answer: await answer(), kind: "answered" };
      } catch {
        reply = { kind: "failed" };
      }

      sendResponse(reply);
    })();

    return true;
  }) satisfies MessageListener;
