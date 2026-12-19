import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useOnline } from "#/ui/needs-connection.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { openItem } from "#/lib/routes.ts";
import { noteActions } from "./note-actions.ts";
import { notePageLife } from "../editor/note-page-life.ts";
import type { NotePageLifeStore } from "../editor/note-page-life.ts";
import type { MovedItems, PageProps } from "../editor/page/page-host.ts";
import type { UnsentNote } from "@repo/contract/workspace/unsent-note";

interface NotePage {
  readonly props: PageProps;
  readonly guarded: boolean;
  readonly leave: NotePageLifeStore["leave"];
  readonly shown: boolean;
  readonly ready: boolean;
}

export interface NotePageOptions {
  readonly focus: boolean;
  readonly deep: boolean;
}

export const useNotePage = (itemId: string, { deep, focus }: NotePageOptions) => {
  const workspace = useWorkspace();
  const queryClient = useQueryClient();
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [actions] = useState(() => noteActions({ itemId, workspace, openItem, queryClient }));
  const offline = !useOnline();
  const [moved, setMoved] = useState<MovedItems>({ ids: [], seq: 0 });
  const keeping = useRef<Promise<unknown>>(Promise.resolve());
  const [kept, setKept] = useState<{ readonly note: UnsentNote | null } | null>(null);

  useEffect(() => {
    let current = true;

    void (async () => {
      const [read] = await Promise.allSettled([workspace.unsent.read(itemId)]);

      if (current) {
        setKept({ note: read.status === "fulfilled" ? read.value : null });
      }
    })();

    return () => {
      current = false;
    };
  }, [workspace, itemId]);

  useEffect(
    () =>
      workspace.onItems((ids) => {
        setMoved((before) => ({ ids: ids === null ? null : [...ids], seq: before.seq + 1 }));
      }),
    [workspace],
  );
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [life] = useState(() => notePageLife({ deep, focus }));
  const { asked, focus: focusOwed, life: now } = useSyncExternalStore(life.subscribe, life.get);
  useEffect(() => {
    life.place(deep);
  }, [life, deep]);
  useEffect(() => {
    if (!offline) {
      life.reconnected();
    }
  }, [life, offline]);

  const keepUnsent: PageProps["keepUnsent"] = async (id, note) => {
    if (id === itemId) {
      setKept({ note });
    }

    const before = keeping.current;

    const write = (async () => {
      await before;
      await actions.keepUnsent(id, note);
    })();

    keeping.current = write.catch(() => null);
    await write;
  };

  return {
    guarded: now.kind === "editing" || now.kind === "asking",
    leave: life.leave,
    props: {
      ...actions,
      focus: focusOwed,
      itemId,
      keepUnsent,
      moved,
      noteState: life.report,
      offline,
      settle: asked,
      settled: life.answer,
      unsent: kept?.note ?? null,
    },
    ready: kept !== null,
    shown: now.kind !== "released",
  } satisfies NotePage;
};
