import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { makingNote } from "@repo/client/offline-writes";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useOnline } from "#/ui/needs-connection.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { openFile } from "#/lib/routes.ts";
import { noteActions } from "./note-actions.ts";
import { notePageLife } from "../editor/note-page-life.ts";
import type { NotePageLifeStore } from "../editor/note-page-life.ts";
import type { MovedFiles, PageProps } from "../editor/page/page-host.ts";

interface NotePage {
  readonly props: PageProps;
  readonly guarded: boolean;
  readonly leave: NotePageLifeStore["leave"];
  readonly shown: boolean;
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
  const making = useIsMutating(makingNote(fileId)) > 0;
  const [moved, setMoved] = useState<MovedFiles>({ ids: [], seq: 0 });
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

  return {
    guarded: now.kind === "editing" || now.kind === "asking",
    leave: life.leave,
    props: {
      ...actions,
      focus: focusOwed,
      fileId,
      making,
      moved,
      noteState: life.report,
      offline,
      settle: asked,
      settled: life.answer,
      unsynced: (holds) => {
        void workspace.unsynced.mark(fileId, holds);
      },
    },
    shown: now.kind !== "released",
  } satisfies NotePage;
};
