import { PathApi } from "platejs";
import type { Path, SlateEditor } from "platejs";

/**
 * A node that hides part of itself keeps the caret out of it: a selection with an end inside
 * `within` and outside `shown` moves to the start of `shown`, or nowhere when nothing is shown.
 */
export const leaveHidden = (editor: SlateEditor, within: Path, shown?: Path) => {
  const { selection } = editor;

  const hidden = (path: Path) =>
    PathApi.isAncestor(within, path) && !(shown !== undefined && PathApi.isAncestor(shown, path));

  if (selection === null || !(hidden(selection.anchor.path) || hidden(selection.focus.path))) {
    return;
  }

  const start = shown === undefined ? undefined : editor.api.start(shown);

  if (start === undefined) {
    editor.tf.deselect();
  } else {
    editor.tf.select(start);
  }
};
