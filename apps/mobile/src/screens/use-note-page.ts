import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useOnline } from "#/ui/needs-connection.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { openFile } from "#/lib/routes.ts";
import { noteActions } from "./note-actions.ts";
import { notePageLife } from "../editor/note-page-life.ts";
import type { NotePageLifeStore } from "../editor/note-page-life.ts";
import type { MovedFiles, PageProps } from "../editor/page/page-host.ts";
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

export const useNotePage = (fileId: string, { deep, focus }: NotePageOptions) => {
  const workspace = useWorkspace();
  const queryClient = useQueryClient();

  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [actions] = useState(() => noteActions({ fileId, workspace, openFile, queryClient }));

  const offline = !useOnline();
  const [moved, setMoved] = useState<MovedFiles>({ ids: [], seq: 0 });
  const keeping = useRef<Promise<unknown>>(Promise.resolve());
  const [kept, setKept] = useState<{ readonly note: UnsentNote | null } | null>(null);

  useEffect(() => {
    let current = true;

    void (async () => {
      const [read] = await Promise.allSettled([workspace.unsent.read(fileId)]);

      if (current) {
        setKept({ note: read.status === "fulfilled" ? read.value : null });
      }
    })();

    return () => {
      current = false;
    };
  }, [workspace, fileId]);

  useEffect(
    () =>
      workspace.onFiles((ids) => {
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
    if (id === fileId) {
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
      fileId,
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
