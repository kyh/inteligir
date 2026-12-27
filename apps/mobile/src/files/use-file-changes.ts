import { folderPaths } from "@repo/client/folder-paths";
import { shownTitle } from "@repo/contract/files/file-name";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import type { FolderNode } from "@repo/contract/workspace/folder-tree";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Alert } from "react-native";

import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "#/ui/needs-connection.ts";
import { pick } from "#/ui/pick-row.tsx";
import { saidRefusal } from "#/ui/said-refusal.ts";
import { foldersToMoveTo } from "./move-targets.ts";

const FOREVER =
  "Their text and files are gone for good. A folder takes everything deleted with it. This can't be undone.";

interface FileToChange {
  readonly id: string;
  readonly title: string;
}

const NO_FOLDERS: readonly FolderNode[] = [];

const askForever = (title: string, run: () => void) => {
  Alert.alert(title, FOREVER, [
    { style: "cancel", text: "Cancel" },
    { onPress: run, style: "destructive", text: "Delete forever" },
  ]);
};

const askTitle = (
  { asks, does, initial }: { asks: string; does: string; initial: string },
  run: (title: string) => void,
) => {
  Alert.prompt(
    asks,
    undefined,
    [
      { style: "cancel", text: "Cancel" },
      {
        onPress: (typed?: string) => {
          const title = (typed ?? "").trim().slice(0, FILE_FIELD_CAPS.line);

          if (title !== "") {
            run(title);
          }
        },
        text: does,
      },
    ],
    "plain-text",
    initial,
  );
};

/** What a person does to a file besides reading and writing it. Offline, all but reading again and emptying Deleted wait on this iPhone. */
export const useFileChanges = () => {
  const { newId, queries, reads, refreshFiles } = useWorkspace();
  const folders = useQuery(reads.scopes()).data?.folders ?? NO_FOLDERS;

  const organize = useMutation(
    queries.workspace.files.organize.mutationOptions({
      onError: saidRefusal("Couldn't change it"),
      onSettled: refreshFiles,
    }),
  );

  const purge = useMutation(
    queries.workspace.files.purge.mutationOptions({
      onError: saidRefusal("Couldn't delete it"),
      onSettled: refreshFiles,
    }),
  );

  const sweep = useMutation(
    queries.workspace.files.sweep.mutationOptions({
      onError: saidRefusal("Couldn't empty Deleted"),
      onSettled: refreshFiles,
    }),
  );

  const refresh = useMutation(
    queries.workspace.files.refresh.mutationOptions({
      onError: saidRefusal("Couldn't read it again"),
      onSettled: refreshFiles,
    }),
  );

  const createFolder = useMutation(
    queries.workspace.files.createFolder.mutationOptions({
      onError: saidRefusal("Couldn't make the folder"),
      onSettled: refreshFiles,
    }),
  );

  return {
    handleEmptyDeleted: () => {
      if (online()) {
        askForever("Delete everything in Deleted forever?", () => {
          sweep.mutate({
            except: [],
            opId: newId(),
            scope: { kind: "deleted" },
            verb: { kind: "purge" },
          });
        });
      }
    },
    askMove: ({ id, title }: FileToChange) => {
      const places = folderPaths(foldersToMoveTo(folders, id));

      pick(
        `Move “${shownTitle(title)}” to`,
        [
          { label: "No folder", value: null },
          ...places.map((place) => ({ label: place.label, value: place.id })),
        ],
        (parentId) => {
          organize.mutate({
            ids: [id],
            opId: newId(),
            parent: parentId === null ? null : { id: parentId },
          });
        },
      );
    },
    askNewFolder: (parentId: string | null) => {
      if (online()) {
        askTitle({ asks: "New folder", does: "Create", initial: "" }, (title) => {
          createFolder.mutate({
            opId: newId(),
            parent: parentId === null ? null : { id: parentId },
            title,
          });
        });
      }
    },
    askPurge: ({ id, title }: FileToChange) => {
      askForever(`Delete “${shownTitle(title)}” forever?`, () => {
        purge.mutate({ ids: [id], opId: newId() });
      });
    },
    askRename: ({ id, title }: FileToChange) => {
      askTitle({ asks: "Rename", does: "Rename", initial: title }, (next) => {
        organize.mutate({ ids: [id], opId: newId(), title: next });
      });
    },
    readAgain: (id: string) => {
      if (online()) {
        refresh.mutate({ id, opId: newId() });
      }
    },
    setPinned: (id: string, pinned: boolean) => {
      organize.mutate({ ids: [id], opId: newId(), pinned });
    },
  };
};

interface OpenFile {
  readonly id: string;
  readonly card: { readonly title: string };
  readonly fields: {
    readonly deletedAt: number | null;
    readonly ownerId: string | null;
    readonly pinnedAt: number | null;
    readonly title: string;
    readonly url: string | null;
  };
}

/** The open file's own menu: nothing for an attachment, which goes where its file goes, or a file in Deleted. */
export const useOpenFileChanges = (file: OpenFile | null) => {
  const changes = useFileChanges();
  const filed = file?.fields.ownerId === null && file.fields.deletedAt === null ? file : null;
  const pinned = (filed?.fields.pinnedAt ?? null) !== null;

  return {
    canChange: filed !== null,
    canReadAgain: (filed?.fields.url ?? null) !== null,
    handleMove: () => {
      if (filed !== null) {
        changes.askMove({ id: filed.id, title: filed.card.title });
      }
    },
    handlePin: () => {
      if (filed !== null) {
        changes.setPinned(filed.id, !pinned);
      }
    },
    handleReadAgain: () => {
      if (filed !== null) {
        changes.readAgain(filed.id);
      }
    },
    handleRename: () => {
      if (filed !== null) {
        changes.askRename({ id: filed.id, title: filed.fields.title });
      }
    },
    pinned,
  };
};
