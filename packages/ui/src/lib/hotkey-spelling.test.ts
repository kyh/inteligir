import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hotkeyCaps, spellHotkey } from "./hotkey-spelling.ts";

describe("the spelling of a chord", () => {
  it("follows Apple's modifier order on a mac keyboard and words elsewhere", () => {
    assert.strictEqual(spellHotkey("mod+shift+f", "meta"), "⇧⌘F");
    assert.strictEqual(spellHotkey("mod+alt+f", "meta"), "⌥⌘F");
    assert.strictEqual(spellHotkey("mod+,", "meta"), "⌘,");
    assert.strictEqual(spellHotkey("mod+\\", "meta"), "⌘\\");
    assert.strictEqual(spellHotkey("mod+b", "meta"), "⌘B");
    assert.strictEqual(spellHotkey("mod+shift+f", "ctrl"), "Ctrl+Shift+F");
    assert.strictEqual(spellHotkey("mod+alt+f", "ctrl"), "Ctrl+Alt+F");
    assert.strictEqual(spellHotkey("mod+g", "ctrl"), "Ctrl+G");
  });

  it("spells a bare key as itself", () => {
    assert.strictEqual(spellHotkey("[", "meta"), "[");
    assert.strictEqual(spellHotkey("]", "ctrl"), "]");
  });
});

describe("the caps of a chord", () => {
  it("draws one cap per key, in the same order the spelling runs", () => {
    assert.deepStrictEqual(hotkeyCaps("mod+p", "meta"), ["⌘", "P"]);
    assert.deepStrictEqual(hotkeyCaps("ctrl+alt+shift+mod+k", "meta"), ["⌃", "⌥", "⇧", "⌘", "K"]);
    assert.deepStrictEqual(hotkeyCaps("mod+shift+f", "ctrl"), ["Ctrl", "Shift", "F"]);
    assert.deepStrictEqual(hotkeyCaps("mod+enter", "meta"), ["⌘", "↩"]);
  });

  it("draws a named key as its glyph on every keyboard", () => {
    assert.deepStrictEqual(hotkeyCaps("shift+down", "meta"), ["⇧", "↓"]);
    assert.deepStrictEqual(hotkeyCaps("left", "ctrl"), ["←"]);
    assert.deepStrictEqual(hotkeyCaps("mod+backspace", "meta"), ["⌘", "⌫"]);
    assert.deepStrictEqual(hotkeyCaps("escape", "ctrl"), ["Esc"]);
    assert.strictEqual(spellHotkey("space", "meta"), "Space");
    assert.strictEqual(spellHotkey("mod+shift+h", "meta"), "⇧⌘H");
  });

  it("folds mod into Ctrl off a mac, where they are one key", () => {
    assert.deepStrictEqual(hotkeyCaps("ctrl+mod+k", "ctrl"), ["Ctrl", "K"]);
  });
});
