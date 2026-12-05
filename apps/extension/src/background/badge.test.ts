import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { deferred } from "@repo/contract/deferred";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import type { Outcome } from "../messages.ts";
import { badged, showOutcome, UNSAID } from "./badge.ts";

beforeEach(() => {
  fakeBrowser.reset();
  mock.timers.enable();
});

afterEach(() => {
  mock.timers.reset();
});

const TAB = 7;

const badge = async () => await browser.action.getBadgeText({ tabId: TAB });

const saving = async (tabId: number) => {
  const run = deferred<Outcome>();
  const scope = badged(tabId, async () => await run.promise);
  await advanceTimers(0);

  return { run, scope };
};

describe("the toolbar's badge", () => {
  it("shows a landed save's check mark for two seconds", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    assert.strictEqual(await badge(), "✓");
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "");
  });

  it("never wipes a later save's progress or refusal with an earlier one's clear", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    const { run, scope } = await saving(TAB);
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "…");
    run.resolve({ kind: "refused", reason: "unsupported-page" });
    await scope;
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "!");
    const title = await browser.action.getTitle({ tabId: TAB });
    assert.strictEqual(title, "Inteligir can't save this kind of page");
  });

  it("shows a check mark for a save that waits for the cloud or the extension's update, and stays on one that waits for a sign-in", async () => {
    await showOutcome(TAB, { kind: "queued", waitsFor: "connection" });
    assert.strictEqual(await badge(), "✓");
    await showOutcome(TAB, { kind: "queued", waitsFor: "update" });
    assert.strictEqual(await badge(), "✓");
    assert.strictEqual(
      await browser.action.getTitle({ tabId: TAB }),
      "Saved once this extension updates",
    );
    await showOutcome(TAB, { kind: "queued", waitsFor: "sign-in" });
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "!");
    assert.strictEqual(
      await browser.action.getTitle({ tabId: TAB }),
      "Saved once you sign in to Inteligir again",
    );
  });

  it("stays on a page already held whose folder and tags didn't change, and says so", async () => {
    await showOutcome(TAB, { created: false, filingMissed: false, kind: "saved", title: "Held" });
    assert.strictEqual(await badge(), "✓");
    await showOutcome(TAB, { created: false, filingMissed: true, kind: "saved", title: "Held" });
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "!");
    assert.strictEqual(
      await browser.action.getTitle({ tabId: TAB }),
      "Already in your library, but its folder and tags didn't change",
    );
  });

  it("shows a later save's check mark for its own two seconds", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    await advanceTimers(1500);
    await badged(
      TAB,
      async () => await Promise.resolve({ created: true, kind: "saved", title: "Second" }),
    );
    await advanceTimers(1000);
    assert.strictEqual(await badge(), "✓");
    await advanceTimers(1000);
    assert.strictEqual(await badge(), "");
  });

  it("clears one tab's check mark on its own, whatever another tab shows", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    await saving(TAB + 1);
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "");
    assert.strictEqual(await browser.action.getBadgeText({ tabId: TAB + 1 }), "…");
  });

  it("leaves the tab idle once a save hands off or says nothing, never stuck on its progress", async () => {
    await showOutcome(TAB, { kind: "refused", reason: "unsupported-page" });
    assert.deepStrictEqual(await badged(TAB, async () => await Promise.resolve(UNSAID)), UNSAID);
    assert.strictEqual(await badge(), "");
    assert.strictEqual(await browser.action.getTitle({ tabId: TAB }), "Save to Inteligir");
  });

  it("leaves the tab idle when a save throws, and lets the throw through", async () => {
    await assert.rejects(
      badged(TAB, async () => await Promise.reject(new Error("the tab closed"))),
      /the tab closed/u,
    );
    assert.strictEqual(await badge(), "");
  });
});
