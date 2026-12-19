import { ElementApi, PathApi } from "platejs";
import type { Descendant, SlateEditor, TElement } from "platejs";

import { toast } from "@repo/ui/lib/toast";

import { sectionOf, sectioned } from "@repo/editor/headless/kits/note-section";
import { stringProp } from "@repo/editor/headless/node-props";
import { getEditorHostActions, getEditorHostIo } from "@repo/editor/host-io";

/** What pressing a button does, as its block keeps it. */
export type ButtonAction =
  | { readonly kind: "none" }
  | { readonly kind: "insert"; readonly fileId: string }
  | { readonly kind: "note"; readonly folderId: string; readonly fromId: string | null };

export const buttonActionOf = (element: TElement) => {
  const insertId = stringProp(element, "insertId");
  const folderId = stringProp(element, "folderId");

  if (insertId !== undefined) {
    return { fileId: insertId, kind: "insert" } satisfies ButtonAction;
  }

  if (folderId !== undefined) {
    return {
      folderId,
      fromId: stringProp(element, "fromId") ?? null,
      kind: "note",
    } satisfies ButtonAction;
  }

  return { kind: "none" } satisfies ButtonAction;
};

/** The block's props for an action, every one set so a change of action drops the last one's. */
export const buttonProps = (action: ButtonAction) => ({
  folderId: action.kind === "note" ? action.folderId : undefined,
  fromId: action.kind === "note" ? (action.fromId ?? undefined) : undefined,
  insertId: action.kind === "insert" ? action.fileId : undefined,
});

// copied blocks get new ids from the editor, so they never share one with the note they came from
const withoutIds: (node: Descendant) => Descendant = (node) =>
  ElementApi.isElement(node) ? freshCopy(node) : node;

const freshCopy: (element: TElement) => TElement = (element) => {
  const { children, id: _id, ...rest } = element;

  return { ...rest, children: children.map(withoutIds) };
};

const readBlocks = async (fileId: string) =>
  await getEditorHostIo()
    .readFileBlocks(fileId)
    .catch(() => null);

/** Adds a copy of another note's blocks right after the button. */
const insertCopy = async (editor: SlateEditor, button: TElement, fileId: string) => {
  const blocks = await readBlocks(fileId);

  if (blocks === null) {
    toast.error("The note this button copies is gone or isn't on this device yet.");

    return;
  }

  const at = editor.api.findPath(button);

  if (at === undefined) {
    return;
  }

  const section = sectionOf(button);

  editor.tf.insertNodes(
    blocks.map((block: TElement) => sectioned(freshCopy(block), section)),
    { at: PathApi.next(at) },
  );
};

/** Makes a note in a folder, holding a copy of a template note's blocks when one is set, and opens it. */
const makeNote = async (folderId: string, fromId: string | null) => {
  const blocks = fromId === null ? [] : await readBlocks(fromId);

  if (blocks === null) {
    toast.error("The template note is gone or isn't on this device yet.");

    return;
  }

  try {
    const made = await getEditorHostActions().files.createNote({
      blocks,
      parentId: folderId,
      title: "",
    });

    getEditorHostIo().openFile(made);
  } catch {
    toast.error("Couldn't make the note. Try again.");
  }
};

export const pressButton = async (editor: SlateEditor, button: TElement, readOnly: boolean) => {
  const action = buttonActionOf(button);

  if (action.kind === "insert" && !readOnly) {
    await insertCopy(editor, button, action.fileId);
  } else if (action.kind === "note") {
    await makeNote(action.folderId, action.fromId);
  }
};
