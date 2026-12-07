import { useId, useMemo, useState } from "react";
import type { TElement } from "platejs";
import { useEditorRef } from "platejs/react";

import { cn } from "@repo/ui/lib/cn";

import {
  nameReadElsewhere,
  namesBefore,
  submitFormulaEntry,
} from "@repo/editor/formulas/formula-apply";
import { entryTextOf } from "@repo/editor/formulas/formula-entry";
import { pillOf } from "@repo/editor/headless/formulas/pill-nodes";

const NOTICE_CLASS = "w-48 px-1.5 pb-0.5 text-caption";

const FormulaEntryNotice = ({
  id,
  readElsewhere,
  unread,
}: {
  id: string;
  readElsewhere: string | null;
  unread: boolean;
}) => {
  if (unread) {
    return (
      <p id={id} role="alert" className={cn(NOTICE_CLASS, "text-destructive")}>
        Not a formula this note can read. Type one (2+2), name one (price=5), or use the names of
        formulas the note holds.
      </p>
    );
  }

  return readElsewhere === null ? null : (
    <p id={id} className={cn(NOTICE_CLASS, "text-muted-foreground")}>
      A formula earlier in the note is named {readElsewhere}, so {readElsewhere} reads that one.
    </p>
  );
};

export const FormulaEditForm = ({ element, onDone }: { element: TElement; onDone: () => void }) => {
  const editor = useEditorRef();
  const [entry, setEntry] = useState(() => entryTextOf(pillOf(element)));
  const heldBefore = useMemo(() => namesBefore(editor, element), [editor, element]);
  const readElsewhere = nameReadElsewhere(heldBefore, entry);
  const [refused, setRefused] = useState<string | null>(null);
  const unread = refused === entry;
  const noticeId = useId();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();

        if (submitFormulaEntry(editor, element, entry)) {
          onDone();
        } else {
          setRefused(entry);
        }
      }}
    >
      <input
        aria-label="Edit formula"
        aria-describedby={unread || readElsewhere !== null ? noticeId : undefined}
        aria-invalid={unread}
        className="w-48 rounded-sm bg-transparent px-1.5 py-0.5 font-mono text-body outline-none"
        value={entry}
        onChange={(event) => {
          setEntry(event.target.value);
        }}
        onFocus={(event) => {
          event.currentTarget.select();
        }}
      />
      <FormulaEntryNotice id={noticeId} unread={unread} readElsewhere={readElsewhere} />
    </form>
  );
};
