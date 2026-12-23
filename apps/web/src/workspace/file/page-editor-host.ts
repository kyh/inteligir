import { syncNote } from "@repo/client/note-bodies";
import { isMakingNote } from "@repo/client/offline-writes";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";
import { installEditorHost, setWorkspaceTitles } from "@repo/editor/host-io";
import type { EditorHostIo } from "@repo/editor/host-io";
import { keptOnDevice } from "@repo/editor/file/kept-docs";
import { MutationObserver, onlineManager, QueryObserver } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";

import { scopeTitle } from "@repo/client/workspace-labels";
import { newId } from "../cloud/new-id.ts";
import { markUnsyncedNote } from "../cloud/unsynced-notes.ts";
import { fileUrl, readBlob, uploadFile } from "../cloud/workspace-files.ts";
import type { pageData } from "../cloud/page-data.ts";
import type { WorkspaceGoes } from "../workspace-history.ts";
import type { FrameStore } from "../frame-store.ts";

interface PageEditorPorts extends ReturnType<typeof pageData> {
  readonly queryClient: QueryClient;
  readonly goes: Pick<WorkspaceGoes, "now" | "openFile" | "showScope">;
  readonly frame: Pick<FrameStore, "compose" | "revealPanel">;
}

const orNone = async <T>(read: Promise<T>) => {
  try {
    return await read;
  } catch (error) {
    if (isOrpcError(error) && error.code === NotFoundError.code) {
      return null;
    }

    throw error;
  }
};

export const installPageEditorHost = ({
  cloud,
  goes,
  queries,
  writes,
  queryClient,
  wire,
  frame,
}: PageEditorPorts) => {
  const { client } = wire;
  const makeNote = new MutationObserver(queryClient, writes.createNote());

  const io: EditorHostIo = {
    fileMaxBytes: BLOB_MAX_BYTES,
    fileSrc: async (sha) => await Promise.resolve(fileUrl(sha)),
    keepBlob: async (bytes, mime) => ({ sha: await uploadFile(cloud, bytes, mime) }),
    notes: {
      follow: (fileId, listener) => {
        const row = new QueryObserver(queryClient, queries.file(fileId));
        let seq = row.getCurrentResult().data?.seq;

        return row.subscribe(({ data }) => {
          if (data !== undefined && data.seq !== seq) {
            ({ seq } = data);
            listener();
          }
        });
      },
      keep: keptOnDevice,
      making: (fileId) => isMakingNote(queryClient, fileId),
      reach: {
        get: () => onlineManager.isOnline(),
        subscribe: (listener) =>
          onlineManager.subscribe(() => {
            listener();
          }),
      },
      sync: async (fileId, update, vector) => await syncNote(client, fileId, update, vector),
      unsynced: markUnsyncedNote,
    },
    openFile: (fileId) => {
      goes.openFile(fileId);
    },
    readBlob: async (sha) => await readBlob(cloud, sha),
    views: {
      choices: async () => {
        const { folders, views } = await queryClient.query(queries.scopes());

        return views.map((view) => ({
          id: view.id,
          name: view.name,
          place:
            view.source.kind === "folder"
              ? scopeTitle({ kind: "parent", parentId: view.source.folderId }, folders, "")
              : "Smart folder",
        }));
      },
    },
    readFileBlocks: async (fileId) => {
      const file = await orNone(client.workspace.files.get({ id: fileId }));

      return file?.blocks.map(({ block }) => block) ?? null;
    },
  };

  installEditorHost({
    actions: {
      agent: {
        askAboutSelection: (selection) => {
          frame.compose({ kind: "asked", passage: selection });
          frame.revealPanel("agent");
        },
      },
      files: {
        createNote: async (note) => {
          const { openFile } = goes.now();

          const beside =
            openFile === null
              ? undefined
              : queryClient.getQueryData(queries.file(openFile).queryKey);

          const id = newId();

          const made = makeNote.mutate({
            blocks: note.blocks,
            id,
            parentId:
              note.parentId === undefined ? (beside?.fields.parentId ?? null) : note.parentId,
            savedAt: Date.now(),
            title: note.title,
          });

          made.catch(() => null);

          return await Promise.resolve(id);
        },
      },
    },
    io,
  });

  return () => {
    const titles = new QueryObserver(queryClient, queries.titles());

    const handTitles = () => {
      const { data } = titles.getCurrentResult();

      if (data !== undefined) {
        setWorkspaceTitles(data.targets, data.folders);
      }
    };

    handTitles();

    return titles.subscribe(handTitles);
  };
};
