import { KEYS } from "platejs";
import { createPlateEditor } from "platejs/react";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { EDITOR_SHORTCUTS } from "./editor-shortcuts.ts";
import { BasicMarksKit } from "./kits/basic-marks-kit.ts";
import { EDITOR_KIT } from "./kits/editor-kit.ts";
import { MARK_SHORTCUTS, markPluginShortcuts, markShortcut } from "./mark-shortcuts.ts";

const toggleShortcutSchema = z.object({ keys: z.string() }).nullish();

const resolvedToggle = (mark: string) => {
  const editor = createPlateEditor({ plugins: BasicMarksKit });

  return toggleShortcutSchema.parse(editor.getPlugin({ key: mark }).shortcuts.toggle);
};

describe("the mark chords", () => {
  it("are what Plate runs, row for row", () => {
    for (const row of MARK_SHORTCUTS) {
      assert.deepStrictEqual(resolvedToggle(row.mark), { keys: row.hotkey });
    }
  });

  it("name each mark once, and inline code stays with the editor's table", () => {
    const marks = MARK_SHORTCUTS.map((row) => row.mark);
    assert.strictEqual(new Set(marks).size, marks.length);
    assert.strictEqual(markShortcut(KEYS.code), null);
    assert.throws(() => markPluginShortcuts(KEYS.code), /no row/u);
    assert.strictEqual(
      EDITOR_SHORTCUTS.some((row) => row.action === "toggle-code-mark"),
      true,
    );
  });

  it("leave a mark with no chord unbound rather than on a Plate default", () => {
    assert.strictEqual(resolvedToggle(KEYS.strikethrough), undefined);
  });

  it("are the only chords a plugin of the editor holds, Plate's paragraph chord nulled", () => {
    const editor = createPlateEditor({ plugins: EDITOR_KIT });
    assert.deepStrictEqual(
      Object.keys(editor.meta.shortcuts).toSorted(),
      MARK_SHORTCUTS.map((row) => `${row.mark}.toggle`).toSorted(),
    );
  });
});
