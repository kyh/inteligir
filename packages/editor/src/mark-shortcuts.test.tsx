import { KEYS } from "platejs";
import { createPlateEditor } from "platejs/react";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { EDITOR_SHORTCUTS } from "./editor-shortcuts.ts";
import { BasicMarksKit } from "./kits/basic-marks-kit.tsx";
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
      expect(resolvedToggle(row.mark)).toStrictEqual({ keys: row.hotkey });
    }
  });

  it("name each mark once, and inline code stays with the editor's table", () => {
    const marks = MARK_SHORTCUTS.map((row) => row.mark);
    expect(new Set(marks).size).toBe(marks.length);
    expect(markShortcut(KEYS.code)).toBeNull();
    expect(() => markPluginShortcuts(KEYS.code)).toThrow(/no row/u);
    expect(EDITOR_SHORTCUTS.some((row) => row.action === "toggle-code-mark")).toBe(true);
  });

  it("leave a mark with no chord unbound rather than on a Plate default", () => {
    expect(resolvedToggle(KEYS.strikethrough)).toBeUndefined();
  });

  it("are the only chords a plugin of the editor holds, Plate's paragraph chord nulled", () => {
    const editor = createPlateEditor({ plugins: EDITOR_KIT });
    expect(Object.keys(editor.meta.shortcuts).toSorted()).toStrictEqual(
      MARK_SHORTCUTS.map((row) => `${row.mark}.toggle`).toSorted(),
    );
  });
});
