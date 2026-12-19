import { KEYS } from "platejs";
import type { PlateEditor } from "platejs/react";

import {
  BREADCRUMB_BLOCK_KEY,
  BUTTON_BLOCK_KEY,
  TOC_BLOCK_KEY,
  VIEW_BLOCK_KEY,
} from "@repo/editor/headless/dialect-node-keys";

const insertLeafBlock = (editor: PlateEditor, type: string, props: Record<string, string> = {}) => {
  editor.tf.insertNodes({ ...props, children: [{ text: "" }], type }, { select: true });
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

export const insertViewBlock = (editor: PlateEditor, viewId: string) => {
  insertLeafBlock(editor, VIEW_BLOCK_KEY, { viewId });
};

export const insertButton = (editor: PlateEditor) => {
  insertLeafBlock(editor, BUTTON_BLOCK_KEY, { label: "New button" });
};
