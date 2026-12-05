import { PathApi } from "platejs";
import type { Path, SlateEditor, TElement } from "platejs";

import type { Pill } from "@repo/editor/headless/formulas/displays";
import { renameIn } from "@repo/editor/headless/formulas/expression";
import { entryName, pillFromEntryIn } from "@repo/editor/formulas/formula-entry";
import { pillEntries, pillOf } from "@repo/editor/headless/formulas/pill-nodes";
import type { PillEntry } from "@repo/editor/headless/formulas/pill-nodes";

const respelled = (
  pills: readonly PillEntry[],
  at: Path,
  from: string | undefined,
  to: string | undefined,
) => {
  if (from === undefined || to === undefined) {
    return [] satisfies { at: Path; source: string }[];
  }

  const read = pills.find(({ node }) => pillOf(node).name === from);

  return (
    read === undefined || !PathApi.equals(read.at, at)
      ? []
      : pills.flatMap((pill) =>
          pill === read
            ? []
            : [{ at: pill.at, source: renameIn(pillOf(pill.node).source, from, to) }],
        )
  ) satisfies { at: Path; source: string }[];
};

const applyFormulaEdit = (editor: SlateEditor, element: TElement, next: Pill) => {
  const at = editor.api.findPath(element);

  if (at === undefined) {
    return false;
  }

  const readers = respelled(pillEntries(editor.children), at, pillOf(element).name, next.name);
  editor.tf.withoutNormalizing(() => {
    editor.tf.setNodes({ name: next.name, source: next.source }, { at });

    for (const reader of readers) {
      editor.tf.setNodes({ source: reader.source }, { at: reader.at });
    }
  });

  return true;
};

export const namesBefore = (editor: SlateEditor, element: TElement) => {
  const at = editor.api.findPath(element);

  return new Set(
    at === undefined
      ? []
      : pillEntries(editor.children)
          .filter((pill) => PathApi.isBefore(pill.at, at))
          .flatMap(({ node }) => pillOf(node).name ?? []),
  ) satisfies ReadonlySet<string>;
};

/** The name an entry gives that a formula earlier in the note already holds, which then reads that one. */
export const nameReadElsewhere = (heldBefore: ReadonlySet<string>, entry: string) => {
  const name = entryName(entry);

  return name !== undefined && heldBefore.has(name) ? name : null;
};

/**
 * A pill's entry, applied: its new name and source, every pill that read its old name respelled,
 * and nothing for an entry the note cannot read. Answers whether it applied.
 */
export const submitFormulaEntry = (editor: SlateEditor, element: TElement, entry: string) => {
  const pill = pillFromEntryIn(editor, entry);

  return pill !== null && applyFormulaEdit(editor, element, pill);
};
