import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hotkeyFor, shortcutFor } from "./shortcuts.ts";

type Pressed = Parameters<typeof shortcutFor>[0];

const key = (pressed: Partial<Pressed>) =>
  ({
    altKey: false,
    ctrlKey: false,
    isComposing: false,
    key: "",
    metaKey: false,
    shiftKey: false,
    target: null,
    ...pressed,
  }) satisfies Pressed;

describe("the tab's table", () => {
  it("spells each row the way is-hotkey does", () => {
    assert.strictEqual(hotkeyFor("select-all"), "mod+a");
    assert.strictEqual(hotkeyFor("extend-down"), "shift+down");
    assert.strictEqual(hotkeyFor("delete-selection"), "mod+backspace");
    assert.strictEqual(hotkeyFor("quick-look"), "space");
    assert.strictEqual(hotkeyFor("save-clipboard"), "mod+v");
    assert.strictEqual(hotkeyFor("toggle-rail"), "[");
  });

  it("reads a key for the listener it belongs to", () => {
    assert.strictEqual(
      shortcutFor(key({ key: "ArrowRight" }), "grid", "meta")?.action,
      "move-right",
    );
    assert.strictEqual(
      shortcutFor(key({ key: "ArrowDown", shiftKey: true }), "grid", "meta")?.action,
      "extend-down",
    );
    assert.strictEqual(shortcutFor(key({ key: " " }), "grid", "meta")?.action, "quick-look");
    assert.strictEqual(
      shortcutFor(key({ key: "Escape" }), "grid", "meta")?.action,
      "clear-selection",
    );
    assert.strictEqual(
      shortcutFor(key({ key: "Escape" }), "item", "meta")?.action,
      "back-to-workspace",
    );
    assert.strictEqual(shortcutFor(key({ key: "Enter" }), "item", "meta"), null);
    assert.strictEqual(
      shortcutFor(key({ key: "k", metaKey: true }), "window", "meta")?.action,
      "open-agent",
    );
    assert.strictEqual(shortcutFor(key({ key: "v", metaKey: true }), "window", "meta"), null);
  });

  it("holds the modifier to the platform's", () => {
    assert.strictEqual(
      shortcutFor(key({ key: "a", metaKey: true }), "grid", "meta")?.action,
      "select-all",
    );
    assert.strictEqual(shortcutFor(key({ ctrlKey: true, key: "a" }), "grid", "meta"), null);
    assert.strictEqual(
      shortcutFor(key({ ctrlKey: true, key: "A" }), "grid", "ctrl")?.action,
      "select-all",
    );
    assert.strictEqual(shortcutFor(key({ key: "a" }), "grid", "meta"), null);
    assert.strictEqual(
      shortcutFor(key({ key: "K", metaKey: true, shiftKey: true }), "window", "meta"),
      null,
    );
  });

  it("leaves a key inside an IME composition to the composer", () => {
    assert.strictEqual(shortcutFor(key({ isComposing: true, key: "Enter" }), "grid", "meta"), null);
    // oxlint-disable-next-line typescript/no-deprecated -- Safari's composing Enter, as ime.ts reads it
    assert.strictEqual(shortcutFor(key({ key: "Enter", keyCode: 229 }), "grid", "meta"), null);
    assert.strictEqual(shortcutFor(key({ key: "Enter" }), "grid", "meta")?.action, "open-item");
  });

  it("takes no chord with alt, and no bare key that claims a modifier", () => {
    assert.strictEqual(shortcutFor(key({ altKey: true, key: "ArrowLeft" }), "grid", "meta"), null);
    assert.strictEqual(shortcutFor(key({ key: "Backspace" }), "grid", "meta"), null);
    assert.strictEqual(shortcutFor(key({ key: "ArrowLeft", metaKey: true }), "grid", "meta"), null);
  });
});
