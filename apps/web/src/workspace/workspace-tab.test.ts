import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";

import { SESSION_READ_MS } from "#/lib/auth-client.ts";
import type { SessionState } from "#/lib/auth-client.ts";
import { signInHref } from "#/lib/next-path.ts";

import { createTabSession } from "./workspace-tab.ts";

const HERE = { pathname: "/workspace", search: "?file=0199a4c2-0000-7000-8000-0000000000e1" };

const SIGNED_IN: SessionState = {
  kind: "signed-in",
  user: { email: "person@example.com", id: "u1", name: "" },
};

beforeEach(() => {
  mock.timers.enable();
});

afterEach(() => {
  mock.timers.reset();
});

const tabOver = (answers: SessionState[] = []) => {
  const went: string[] = [];
  const wentAs: string[] = [];
  const counts = { forgotten: 0, heard: 0 };

  const tab = createTabSession({
    forget: () => {
      counts.forgotten += 1;
    },
    location: {
      ...HERE,
      assign: (to) => {
        went.push(String(to));
        wentAs.push(tab.store.get().kind);
      },
    },
    read: async () => await Promise.resolve(answers.shift() ?? SIGNED_IN),
  });

  tab.store.subscribe(() => {
    counts.heard += 1;
  });

  return { counts, standing: tab.store.get, tab, went, wentAs };
};

describe("where a tab's session stands", () => {
  it("goes to sign-in once, to come back here, however many calls hear the session end", () => {
    const { counts, standing, tab, went, wentAs } = tabOver();
    tab.end({ kind: "ended", why: "signed-out" });
    tab.end({ kind: "ended", why: "signed-out" });
    tab.end({ kind: "ended", why: "gone" });
    assert.deepStrictEqual(went, [signInHref(HERE)]);
    assert.deepStrictEqual(wentAs, ["ended"]);
    assert.deepStrictEqual(counts, { forgotten: 1, heard: 1 });
    assert.deepStrictEqual(standing(), { kind: "ended", why: "signed-out" });
  });

  it("says a browser the floor refused is too old, and keeps its session and its page", () => {
    const { counts, standing, tab, went } = tabOver();

    tab.end({ kind: "ended", why: "outdated" });
    tab.end({ kind: "ended", why: "signed-out" });
    assert.deepStrictEqual(went, []);
    assert.deepStrictEqual(counts, { forgotten: 0, heard: 1 });
    assert.deepStrictEqual(standing(), { kind: "ended", why: "outdated" });
  });

  it("goes home once the account is deleted, whatever end is heard after", () => {
    const { standing, tab, went } = tabOver();
    tab.end({ kind: "left", why: "deleted" });
    tab.end({ kind: "ended", why: "signed-out" });
    assert.deepStrictEqual(went, ["/"]);
    assert.deepStrictEqual(standing(), { kind: "left" });
  });

  it("makes a leave do nothing once the session has ended", () => {
    const { counts, tab, went } = tabOver();
    tab.end({ kind: "ended", why: "signed-out" });
    tab.end({ kind: "left", why: "signed-out" });
    assert.deepStrictEqual(went, [signInHref(HERE)]);
    assert.strictEqual(counts.forgotten, 1);
  });

  it("stops checking the session once this tab is out of date", async () => {
    const read = mock.fn(async () => await Promise.resolve(SIGNED_IN));

    const tab = createTabSession({
      read,
      forget: () => {},
      location: { ...HERE, assign: () => {} },
    });

    tab.end({ kind: "ended", why: "outdated" });
    await advanceTimers(SESSION_READ_MS);
    assert.strictEqual(read.mock.callCount(), 0);
  });

  it("finds out at the keeper's read that the session ended elsewhere, and leaves once", async () => {
    const { standing, went } = tabOver([
      { kind: "unknown" },
      { kind: "signed-out" },
      { kind: "signed-out" },
    ]);

    await advanceTimers(SESSION_READ_MS);
    assert.deepStrictEqual(standing(), { kind: "live" });

    await advanceTimers(SESSION_READ_MS);
    assert.deepStrictEqual(went, [signInHref(HERE)]);
    await advanceTimers(SESSION_READ_MS);
    assert.strictEqual(went.length, 1);
  });
});
