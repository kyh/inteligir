import { shownTitle } from "@repo/contract/files/file-name";
import { useMutation } from "@tanstack/react-query";
import { ActionSheetIOS, Alert } from "react-native";

import { useFileChanges } from "#/files/use-file-changes.ts";
import { openFile, openViewer } from "#/lib/routes.ts";
import { useMoveToDeleted, useWorkspace } from "#/runtime/workspace-hooks.ts";
import { saidRefusal } from "#/ui/said-refusal.ts";
import type { ListedFile } from "./workspace-card.tsx";

export const openRow = (row: ListedFile) => {
  if (row.fields.kind === "image" || row.fields.kind === "pdf") {
    openViewer(row.id);

    return;
  }

  openFile(row.id);
};

/** What holding a file's row offers: the whole of a file's menu, or a deleted file's two ways out. */
export const useRowActions = () => {
  const { newId, queries, refreshFiles } = useWorkspace();
  const changes = useFileChanges();
  const moveToDeleted = useMoveToDeleted();

  const restore = useMutation(
    queries.workspace.files.restore.mutationOptions({
      onSettled: refreshFiles,
      onError: saidRefusal("Couldn't restore"),
      onSuccess: ({ addressHeld }) => {
        if (addressHeld.length > 0) {
          Alert.alert(
            "Couldn't restore",
            "Another file already holds this address. Delete it and try again.",
          );
        }
      },
    }),
  );

  const duplicate = useMutation(
    queries.workspace.files.duplicate.mutationOptions({
      onSettled: refreshFiles,
      onError: saidRefusal("Couldn't copy"),
    }),
  );

  const showRowActions = (row: ListedFile) => {
    const { deletedAt, kind, pinnedAt, title, url } = row.fields;
    const named = { id: row.id, title: row.card.title };

    const live = [
      {
        label: "Move to…",
        run: () => {
          changes.askMove(named);
        },
      },
      {
        label: "Rename…",
        run: () => {
          changes.askRename({ id: row.id, title });
        },
      },
      {
        label: pinnedAt === null ? "Pin" : "Unpin",
        run: () => {
          changes.setPinned(row.id, pinnedAt === null);
        },
      },
      ...(kind === "url"
        ? []
        : [
            {
              label: "Duplicate",
              run: () => {
                duplicate.mutate({ id: row.id, opId: newId() });
              },
            },
          ]),
      ...(url === null
        ? []
        : [
            {
              label: "Read the page again",
              run: () => {
                changes.readAgain(row.id);
              },
            },
          ]),
      {
        label: "Move to Deleted",
        run: () => {
          moveToDeleted(row.id);
        },
      },
    ];

    const deleted = [
      {
        label: "Restore",
        run: () => {
          restore.mutate({ ids: [row.id], opId: newId() });
        },
      },
      {
        label: "Delete forever…",
        run: () => {
          changes.askPurge(named);
        },
      },
    ];

    const actions = [
      {
        label: "Open",
        run: () => {
          openRow(row);
        },
      },
      ...(deletedAt === null ? live : deleted),
    ];

    ActionSheetIOS.showActionSheetWithOptions(
      {
        cancelButtonIndex: 0,
        destructiveButtonIndex: actions.length,
        options: ["Cancel", ...actions.map(({ label }) => label)],
        title: shownTitle(row.card.title),
      },
      (index) => {
        actions[index - 1]?.run();
      },
    );
  };

  return { duplicate, showRowActions };
};
