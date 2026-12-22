import type { QueryClient } from "@tanstack/react-query";
import { createNote, readBlocks, syncNote } from "@repo/client/note-bodies";
import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import type { PhoneWorkspace } from "../runtime/compose-runtime.ts";
import type { WorkspaceActions } from "../editor/page/workspace-actions.ts";

export interface NoteActionsArgs {
  readonly fileId: string;
  readonly workspace: Pick<PhoneWorkspace, "client" | "files" | "newId" | "queries" | "saves">;
  readonly queryClient: QueryClient;
  readonly openFile: (fileId: string) => void;
}

const orNone = async <T>(read: Promise<T>) => {
  try {
    return await read;
  } catch (error) {
    if (isOrpcError(error) && error.defined && error.code === "NOT_FOUND") {
      return null;
    }

    throw error;
  }
};

export const noteActions = ({ fileId, workspace, openFile, queryClient }: NoteActionsArgs) => {
  const { client, files, newId, queries, saves } = workspace;

  return {
    createNote: async ({ parentId, ...note }) => {
      const beside =
        parentId === undefined ? await orNone(client.workspace.files.row({ id: fileId })) : null;

      return await createNote(client, note, {
        parentId: parentId === undefined ? (beside?.fields.parentId ?? null) : parentId,
        id: newId(),
        opId: newId(),
      });
    },
    keepBlob: async ({ base64, mediaType }) => {
      const kept = await saves.keepBlob({ bytes: bytesFromBase64(base64), mime: mediaType });

      if (kept.kind !== "answered") {
        throw new Error(
          kept.kind === "refused" ? kept.message : `the file was not sent: ${kept.kind}`,
        );
      }

      return { sha: kept.answer };
    },
    linkTargets: async () => {
      const options = queries.workspace.listing.titles.queryOptions();
      let answer = queryClient.getQueryData(options.queryKey);

      try {
        answer = await queryClient.query({ ...options, networkMode: "offlineFirst", retry: false });
      } catch (error) {
        if (answer === undefined) {
          throw error;
        }
      }

      return { folders: answer.folders, targets: answer.targets };
    },
    openFile,
    readBlob: async (sha) => {
      const file = await files.heldFile(sha);

      return file === null ? null : { base64: base64FromBytes(file.bytes), mediaType: file.mime };
    },
    readFile: async (id) => {
      const blocks = await readBlocks(queries, queryClient, id);

      return blocks === null ? null : [...blocks];
    },
    syncNote: async (id, update, vector) => {
      const synced = await syncNote(client, id, bytesFromBase64(update), bytesFromBase64(vector));

      return synced.kind === "deleted" || synced.kind === "missing"
        ? synced
        : {
            kind: synced.kind,
            update: base64FromBytes(synced.update),
            vector: base64FromBytes(synced.vector),
          };
    },
  } satisfies WorkspaceActions;
};
