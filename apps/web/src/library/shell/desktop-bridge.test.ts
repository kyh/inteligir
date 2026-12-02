import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { desktopBridge } from "./desktop-bridge.ts";
import type { DesktopUpdateState } from "./desktop-bridge.ts";
import { underShell as standIn } from "../test-support/desktop-shell.test-utils.ts";

afterEach(() => {
  mock.restoreAll();
});

type ShellAnswer = {
  readonly message?: string;
  readonly status: string;
  readonly version?: string;
} | null;

const silenced = () => mock.method(console, "warn", () => {});

let push: ReturnType<typeof standIn>["push"] = () => {};

const underShell = (answer: (command: string) => ShellAnswer) => {
  const shell = standIn(answer);
  ({ push } = shell);
  const bridge = desktopBridge(shell.host);

  if (bridge === null) {
    throw new Error("the bridge stayed shut under the shell");
  }

  return bridge;
};

describe("the Mac app's door", () => {
  it("is shut in a browser tab", () => {
    assert.strictEqual(desktopBridge({}), null);
    assert.strictEqual(desktopBridge(undefined), null);
  });

  it("asks the shell's command and hands back the state it answered", async () => {
    const asked: string[] = [];

    const bridge = underShell((command) => {
      asked.push(command);

      return { status: "available", version: "1.2.3" };
    });

    assert.deepStrictEqual(await bridge.checkForUpdates(), {
      status: "available",
      version: "1.2.3",
    });
    await bridge.downloadUpdate();
    await bridge.installUpdate();
    assert.deepStrictEqual(asked, ["check-for-updates", "download-update", "install-update"]);
  });

  it("tells a check that failed from a download and an install that did", async () => {
    const bridge = underShell((command) =>
      command === "check-for-updates"
        ? { message: "offline", status: "check-failed" }
        : {
            message: "offline",
            status: command === "download-update" ? "download-failed" : "install-failed",
            version: "1.2.3",
          },
    );

    assert.deepStrictEqual(await bridge.checkForUpdates(), {
      message: "offline",
      status: "check-failed",
    });
    assert.deepStrictEqual(await bridge.downloadUpdate(), {
      message: "offline",
      status: "download-failed",
      version: "1.2.3",
    });
    assert.deepStrictEqual(await bridge.installUpdate(), {
      message: "offline",
      status: "install-failed",
      version: "1.2.3",
    });
  });

  it("answers none, and says so, for an answer it does not know or a command the shell refused", async () => {
    const warned = silenced();

    const bridge = underShell((command) => {
      if (command === "install-update") {
        throw new Error("not allowed");
      }

      return { status: "ready" };
    });

    assert.strictEqual(await bridge.checkForUpdates(), null);
    assert.strictEqual(await bridge.installUpdate(), null);
    assert.strictEqual(warned.mock.callCount(), 2);
  });

  it("hands a listener every state the shell pushes, and drops a frame it does not know", async () => {
    const warned = silenced();
    const bridge = underShell(() => null);
    const heard: DesktopUpdateState[] = [];

    const stop = bridge.onUpdateState((state) => {
      heard.push(state);
    });

    await waitFor(() => {
      push("update-state", { downloadPercent: 40, status: "downloading" });
      assert.ok(heard.length > 0);
    });
    push("update-state", { status: "ready" });
    assert.deepStrictEqual(heard.at(-1), { downloadPercent: 40, status: "downloading" });
    assert.ok(heard.every((state) => state.status === "downloading"));
    assert.strictEqual(warned.mock.callCount(), 1);
    stop();
  });
});
