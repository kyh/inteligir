import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import { showOutcome, showSaving } from "./badge.ts";

beforeEach(() => {
  fakeBrowser.reset();
  mock.timers.enable();
});

afterEach(() => {
  mock.timers.reset();
});

const TAB = 7;

const badge = async () => await browser.action.getBadgeText({ tabId: TAB });

describe("the toolbar's badge", () => {
  it("shows a landed save's check mark for two seconds", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    assert.strictEqual(await badge(), "✓");
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "");
  });

  it("never wipes a later save's progress or refusal with an earlier one's clear", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    await showSaving(TAB);
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "…");
    await showOutcome(TAB, { kind: "refused", reason: "unsupported-page" });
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

  it("shows a later save's check mark for its own two seconds", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    await advanceTimers(1500);
    await showSaving(TAB);
    await showOutcome(TAB, { created: true, kind: "saved", title: "Second" });
    await advanceTimers(1000);
    assert.strictEqual(await badge(), "✓");
    await advanceTimers(1000);
    assert.strictEqual(await badge(), "");
  });

  it("clears one tab's check mark on its own, whatever another tab shows", async () => {
    await showOutcome(TAB, { created: true, kind: "saved", title: "File over app" });
    await showSaving(TAB + 1);
    await advanceTimers(2000);
    assert.strictEqual(await badge(), "");
    assert.strictEqual(await browser.action.getBadgeText({ tabId: TAB + 1 }), "…");
  });
});
