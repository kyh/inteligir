import type { QueryClient } from "@tanstack/react-query";
import { createNote, noteStanding, readNote, saveNote } from "@repo/client/note-bodies";
import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import type { PhoneWorkspace } from "../runtime/compose-runtime.ts";
import type { WorkspaceActions } from "../editor/page/workspace-actions.ts";

export interface NoteActionsArgs {
  readonly fileId: string;
  readonly workspace: Pick<
    PhoneWorkspace,
    "client" | "files" | "newId" | "queries" | "saves" | "unsent"
  >;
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
  const { client, files, newId, queries, saves, unsent } = workspace;

  return {
    keepUnsent: async (id, note) => {
      await unsent.write(id, note);
    },
    createNote: async (note) => {
      const beside = await orNone(client.workspace.files.row({ id: fileId }));

      return await createNote(client, note, {
        parentId: beside?.fields.parentId ?? null,
        id: newId(),
        opId: newId(),
      });
    },
    keepBlob: async ({ base64, mediaType }) => {
      const kept = await saves.keepBlob({ bytes: bytesFromBase64(base64), mime: mediaType });

      if (kept.kind !== "landed") {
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

      return answer.targets.map(({ id, title }) => ({ id, title }));
    },
    noteStanding: async (id) => {
      const row = await orNone(client.workspace.files.row({ id }));

      return row === null ? null : noteStanding(row);
    },
    openFile,
    readBlob: async (sha) => {
      const file = await files.heldFile(sha);

      return file === null ? null : { base64: base64FromBytes(file.bytes), mediaType: file.mime };
    },
    readFile: async (id) => {
      const note = await readNote(queries, queryClient, id);

      return note?.blocks.map(({ block }) => block) ?? null;
    },
    readNote: async (id) => await readNote(queries, queryClient, id),
    saveNote: async (save) => await saveNote(client, save),
  } satisfies WorkspaceActions;
};
