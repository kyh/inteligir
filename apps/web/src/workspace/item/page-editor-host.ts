import { noteStanding, readNote, saveNote } from "@repo/client/note-bodies";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";
import { installEditorHost, setWorkspaceTitles } from "@repo/editor/host-io";
import type { EditorHostIo } from "@repo/editor/host-io";
import { pageUnsentNotes } from "@repo/editor/item/unsent-notes";
import { MutationObserver, onlineManager, QueryObserver } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";

import { fileUrl, readFile, uploadFile } from "../cloud/workspace-files.ts";
import type { pageData } from "../cloud/page-data.ts";
import type { WorkspaceGoes } from "../workspace-history.ts";
import type { FrameStore } from "../frame-store.ts";

interface PageEditorPorts extends ReturnType<typeof pageData> {
  readonly queryClient: QueryClient;
  readonly goes: Pick<WorkspaceGoes, "now" | "openItem" | "showScope">;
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
  const { client, outliving } = wire;
  const makeNote = new MutationObserver(queryClient, writes.createNote());

  const io: EditorHostIo = {
    fileMaxBytes: BLOB_MAX_BYTES,
    fileSrc: async (sha) => await Promise.resolve(fileUrl(sha)),
    keepBlob: async (bytes, mime) => ({ sha: await uploadFile(cloud, bytes, mime) }),
    notes: {
      follow: (itemId, listener) => {
        const row = new QueryObserver(queryClient, queries.item(itemId));

        return row.subscribe(({ data }) => {
          if (data !== undefined) {
            listener(noteStanding(data));
          }
        });
      },
      reach: {
        get: () => onlineManager.isOnline(),
        subscribe: (listener) =>
          onlineManager.subscribe(() => {
            listener();
          }),
      },
      read: async (itemId) => await readNote(wire.orpc, queryClient, itemId),
      save: async (save, outlives) => await saveNote(outlives ? outliving : client, save),
      unsent: pageUnsentNotes(),
    },
    openItem: (itemId) => {
      goes.openItem(itemId);
    },
    readFile: async (sha) => await readFile(cloud, sha),
    readItemBlocks: async (itemId) => {
      const item = await orNone(client.workspace.items.get({ id: itemId }));

      return item?.blocks.map(({ block }) => block) ?? null;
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
      items: {
        createNote: async (note) => {
          const { openItem } = goes.now();

          const beside =
            openItem === null
              ? undefined
              : queryClient.getQueryData(queries.item(openItem).queryKey);

          return await makeNote.mutate({
            into: { parentId: beside?.fields.parentId ?? null },
            note,
          });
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
        setWorkspaceTitles(data.targets);
      }
    };

    handTitles();

    return titles.subscribe(handTitles);
  };
};
