import type { SlateEditor } from "platejs";

import type { BodyBlock } from "@repo/contract/workspace/derive-file";

import { applyBodyChanges } from "./body-change.ts";
import { blockChanges, sectionChanges } from "./block-changes.ts";
import { bodyOfValue } from "./note-blocks.ts";
import { setSection } from "@repo/editor/headless/kits/note-section";
import { blockId } from "@repo/editor/headless/node-props";

const laying = new WeakSet<SlateEditor>();

export const laysBody = (editor: SlateEditor) => laying.has(editor);

export const layBody = (editor: SlateEditor, blocks: readonly BodyBlock[]) => {
  const held = bodyOfValue(editor.children).blocks;
  const changes = blockChanges(held, blocks);
  const sections = sectionChanges(held, blocks);

  if (changes.length === 0 && sections.size === 0) {
    return true;
  }

  let applied = false;
  laying.add(editor);

  try {
    editor.tf.withoutSaving(() => {
      applied = applyBodyChanges(editor, changes).kind === "applied";

      if (!applied) {
        return;
      }

      for (const [id, section] of sections) {
        const at = editor.children.findIndex((node) => blockId(node) === id);

        if (at !== -1) {
          setSection(editor, [at], section);
        }
      }
    });
  } finally {
    laying.delete(editor);
  }

  return applied;
};
