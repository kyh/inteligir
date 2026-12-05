import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { closeVerdict, UNLOAD_BOX, unloadVerdict } from "./window-close.ts";

describe("closing the window", () => {
  test("hides it on a Mac until a quit is asked", () => {
    assert.strictEqual(closeVerdict("darwin", false), "hide");
    assert.strictEqual(closeVerdict("darwin", true), "close");
  });

  test("closes it where no dock brings it back", () => {
    assert.strictEqual(closeVerdict("win32", false), "close");
  });

  test("leaves only on Leave, and stays on Stay or a dismissed box", () => {
    assert.strictEqual(unloadVerdict(UNLOAD_BOX.buttons.indexOf("Leave")), "leave");
    assert.strictEqual(unloadVerdict(UNLOAD_BOX.buttons.indexOf("Stay")), "stay");
    assert.strictEqual(unloadVerdict(UNLOAD_BOX.cancelId), "stay");
  });
});
