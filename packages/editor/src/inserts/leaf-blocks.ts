import { KEYS } from "platejs";
import type { PlateEditor } from "platejs/react";

import { BREADCRUMB_BLOCK_KEY, TOC_BLOCK_KEY } from "@repo/editor/headless/dialect-node-keys";

const insertLeafBlock = (editor: PlateEditor, type: string) => {
  editor.tf.insertNodes({ children: [{ text: "" }], type }, { select: true });
  editor.tf.insertNodes({ children: [{ text: "" }], type: editor.getType(KEYS.p) });
};

export const insertToc = (editor: PlateEditor) => {
  insertLeafBlock(editor, TOC_BLOCK_KEY);
};

export const insertBreadcrumb = (editor: PlateEditor) => {
  insertLeafBlock(editor, BREADCRUMB_BLOCK_KEY);
};

/** Opens the same file picker that typing `[[` does. */
export const insertFileLink = (editor: PlateEditor) => {
  editor.tf.insertNodes(
    { children: [{ text: "" }], trigger: "[", type: editor.getType(KEYS.mentionInput) },
    { select: true },
  );
};
