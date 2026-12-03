import type { PlateEditor } from "platejs/react";

import { titleKey } from "@repo/contract/library/derive-item";

import type { LibraryTitles, LinkTarget } from "@repo/editor/host-io";
import type { PickerRow } from "@repo/editor/inline-combobox";
import { createAndLink, insertPageLink } from "@repo/editor/mention/mention-insert";
import { rankTitles } from "@repo/editor/rank-titles";

const CREATE_VALUE = "__create__";

export const MENTION_PICKER_MAX_ROWS = 50;

type MentionRow = PickerRow &
  (
    | { readonly kind: "link"; readonly target: LinkTarget }
    | { readonly kind: "create"; readonly title: string }
  );

/** The `[[` picker's rows for what was typed: the best titles, capped, then Create for a new one. */
export const mentionRows = ({ byKey, targets }: LibraryTitles, typed: string) => {
  const rows: MentionRow[] = rankTitles(targets, typed)
    .slice(0, MENTION_PICKER_MAX_ROWS)
    .map(
      (target) =>
        ({
          kind: "link",
          onSelect: (picked) => {
            insertPageLink(picked, target);
          },
          target,
          value: target.id,
        }) satisfies MentionRow,
    );

  if (typed !== "" && !byKey.has(titleKey(typed))) {
    rows.push({
      kind: "create",
      onSelect: (picked) => {
        void createAndLink(picked, typed);
      },
      title: typed,
      value: CREATE_VALUE,
    });
  }

  return rows;
};

/**
 * What `]]` after typed words does: links the one item titled so, else leaves the words as the text
 * they are, as the library's own link reads them.
 */
export const linkWords = (
  editor: PlateEditor,
  { byKey }: Pick<LibraryTitles, "byKey">,
  words: string,
) => {
  const named = byKey.get(titleKey(words));

  if (named === undefined || named === null) {
    editor.tf.insertText(`[${words}]]`);

    return;
  }

  insertPageLink(editor, named);
};
