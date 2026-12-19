import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { desktopBridge } from "./shell/desktop-bridge.ts";
import type { DesktopBridge, DesktopUpdateState } from "./shell/desktop-bridge.ts";
import { createUpdatesStore } from "./desktop-updates.ts";
import { underShell } from "./test-support/desktop-shell.test-utils.ts";

afterEach(() => {
  mock.restoreAll();
});

const AVAILABLE: DesktopUpdateState = { status: "available", version: "1.2.3" };

type Ask = () => Promise<DesktopUpdateState | null>;

const fakeBridge = (check: Ask) => {
  const pushes: ((state: DesktopUpdateState) => void)[] = [];

  const bridge = {
    checkForUpdates: mock.fn<Ask>(check),
    downloadUpdate: mock.fn<Ask>(
      async () => await Promise.resolve({ downloadPercent: 0, status: "downloading" }),
    ),
    installUpdate: mock.fn<Ask>(async () => await Promise.resolve(AVAILABLE)),
    onUpdateState: (listener: (state: DesktopUpdateState) => void) => {
      pushes.push(listener);

      return () => {};
    },
  } satisfies DesktopBridge;

  const push = (state: DesktopUpdateState) => {
    for (const listener of pushes) {
      listener(state);
    }
  };

  return { bridge, push };
};

const watching = (store: ReturnType<typeof createUpdatesStore>) => store.subscribe(() => {});

describe("the updates store", () => {
  it("holds nothing in a browser tab", () => {
    const store = createUpdatesStore(null);
    watching(store);
    assert.strictEqual(store.getSnapshot(), null);
  });

  it("checks once as its first screen subscribes, and adopts the answer", async () => {
    const { bridge } = fakeBridge(async () => await Promise.resolve(AVAILABLE));
    const store = createUpdatesStore(bridge);
    assert.strictEqual(bridge.checkForUpdates.mock.callCount(), 0);
    watching(store);
    watching(store);
    await waitFor(() => {
      assert.deepStrictEqual(store.getSnapshot(), AVAILABLE);
    });
    assert.strictEqual(bridge.checkForUpdates.mock.callCount(), 1);
  });

  it("adopts what the shell pushes, and what a move answers", async () => {
    const { bridge, push } = fakeBridge(async () => await Promise.resolve(AVAILABLE));
    const store = createUpdatesStore(bridge);
    watching(store);
    push({ downloadPercent: 40, status: "downloading" });
    assert.deepStrictEqual(store.getSnapshot(), { downloadPercent: 40, status: "downloading" });
    await store.move("download");
    assert.strictEqual(bridge.downloadUpdate.mock.callCount(), 1);
    assert.deepStrictEqual(store.getSnapshot(), { downloadPercent: 0, status: "downloading" });
  });

  it("keeps the last state when a command's answer can't be read", async () => {
    const { bridge } = fakeBridge(async () => await Promise.resolve(null));
    bridge.downloadUpdate.mock.mockImplementationOnce(async () => await Promise.resolve(null));
    const store = createUpdatesStore(bridge);
    watching(store);
    assert.strictEqual(bridge.checkForUpdates.mock.callCount(), 1);
    await Promise.resolve();
    assert.deepStrictEqual(store.getSnapshot(), { status: "idle" });
    bridge.checkForUpdates.mock.mockImplementationOnce(
      async () => await Promise.resolve(AVAILABLE),
    );
    await store.move("check");
    await store.move("download");
    assert.strictEqual(bridge.downloadUpdate.mock.callCount(), 1);
    assert.deepStrictEqual(store.getSnapshot(), AVAILABLE);
  });

  it("treats an answer it can't read alike from the shell's commands and its event", async () => {
    const warned = mock.method(console, "warn", () => {});
    const answers = new Map<string, DesktopUpdateState>([["check-for-updates", AVAILABLE]]);

    const shell = underShell((command) => {
      if (command === "install-update") {
        throw new Error("not allowed");
      }

      return answers.get(command) ?? { status: "ready" };
    });

    const store = createUpdatesStore(desktopBridge(shell.host));
    watching(store);
    await waitFor(() => {
      assert.deepStrictEqual(store.getSnapshot(), AVAILABLE);
    });
    await store.move("download");
    assert.deepStrictEqual(store.getSnapshot(), AVAILABLE);
    await store.move("install");
    assert.deepStrictEqual(store.getSnapshot(), AVAILABLE);
    shell.push("update-state", { status: "ready" });
    assert.deepStrictEqual(store.getSnapshot(), AVAILABLE);
    assert.strictEqual(warned.mock.callCount(), 3);
  });
});
