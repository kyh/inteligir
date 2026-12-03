import { useId, useMemo, useState } from "react";
import type { TElement } from "platejs";
import { useEditorRef } from "platejs/react";

import {
  nameReadElsewhere,
  namesBefore,
  submitFormulaEntry,
} from "@repo/editor/formulas/formula-apply";
import { entryTextOf } from "@repo/editor/formulas/formula-entry";
import { pillOf } from "@repo/editor/headless/formulas/pill-nodes";

export const FormulaEditForm = ({ element, onDone }: { element: TElement; onDone: () => void }) => {
  const editor = useEditorRef();
  const [entry, setEntry] = useState(() => entryTextOf(pillOf(element)));
  const heldBefore = useMemo(() => namesBefore(editor, element), [editor, element]);
  const readElsewhere = nameReadElsewhere(heldBefore, entry);
  const noticeId = useId();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitFormulaEntry(editor, element, entry);
        onDone();
      }}
    >
      <input
        aria-label="Edit formula"
        aria-describedby={readElsewhere === null ? undefined : noticeId}
        className="w-48 rounded-sm bg-transparent px-1.5 py-0.5 font-mono text-body outline-none"
        value={entry}
        onChange={(event) => {
          setEntry(event.target.value);
        }}
        onFocus={(event) => {
          event.currentTarget.select();
        }}
      />
      {readElsewhere === null ? null : (
        <p id={noticeId} className="w-48 px-1.5 pb-0.5 text-caption text-muted-foreground">
          A formula earlier in the note is named {readElsewhere}, so {readElsewhere} reads that one.
        </p>
      )}
    </form>
  );
};
