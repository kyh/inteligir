import type {
  DehydrateOptions,
  Mutation,
  MutationFunction,
  QueryClient,
  QueryKey,
} from "@tanstack/query-core";

import { madeNoteRow } from "@repo/contract/workspace/file-makes";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { ListSettings } from "@repo/contract/workspace/workspace-file";

import { createNote } from "./note-bodies.ts";
import { WORKSPACE_WRITES } from "./workspace-cache.ts";
import type { V1Queries } from "./workspace-cache.ts";

/**
 * Writes that wait out a lost connection and a reload. TanStack Query pauses a mutation while the
 * device is offline; a persister keeps the paused ones, and on the next launch each resumes through
 * the function registered here under its key, since a function itself cannot be kept.
 */

export interface NoteToMake {
  readonly id: string;
  readonly parentId: string | null;
  readonly savedAt: number;
  readonly title: string;
  readonly blocks: readonly WorkspaceBlock[];
}

export type FolderOp =
  | {
      readonly op: "create";
      readonly id: string;
      readonly list: ListSettings | null;
      readonly parentId: string | null;
      readonly title: string;
      readonly opId: string;
    }
  | { readonly op: "rename"; readonly id: string; readonly title: string }
  | { readonly op: "move"; readonly id: string; readonly parentId: string | null }
  | { readonly op: "delete"; readonly id: string };

export const MAKE_NOTE = ["workspace", "make-note"] as const;

export const FOLDER_WRITE = ["workspace", "folder"] as const;

export const writeFolder = async (client: V1Client, op: FolderOp) => {
  switch (op.op) {
    case "create": {
      const made = await client.workspace.files.create({
        blocks: [],
        id: op.id,
        kind: "folder",
        parentId: op.parentId,
        savedAt: Date.now(),
        title: op.title,
      });

      return op.list === null
        ? made
        : await client.workspace.files.setList({ id: op.id, list: op.list, opId: op.opId });
    }

    case "rename": {
      return await client.workspace.files.organize({ ids: [op.id], title: op.title });
    }

    case "move": {
      return await client.workspace.files.organize({
        ids: [op.id],
        parent: op.parentId === null ? null : { id: op.parentId },
      });
    }

    case "delete": {
      return await client.workspace.files.delete({ ids: [op.id] });
    }

    default: {
      throw new Error(`unexpected ${String(op satisfies never)}`);
    }
  }
};

// Waits out a lost connection, and runs one at a time in the workspace's queue, so a property set
// on a new note waits for the note.
const KEPT = { networkMode: "online", scope: WORKSPACE_WRITES } as const;

export const makeNote = async (client: V1Client, note: NoteToMake) =>
  await createNote(client, note, { id: note.id, parentId: note.parentId });

/** Registers how each kept write runs, so one kept from an earlier launch can resume. */
export const installOfflineWrites = (
  queryClient: QueryClient,
  client: V1Client,
  { workspace }: V1Queries,
) => {
  const keep = <D, V>(procedure: {
    readonly mutationKey: () => QueryKey;
    readonly mutationOptions: () => { readonly mutationFn?: MutationFunction<D, V> };
  }) => {
    queryClient.setMutationDefaults(procedure.mutationKey(), {
      ...KEPT,
      mutationFn: procedure.mutationOptions().mutationFn,
    });
  };

  keep(workspace.files.organize);
  keep(workspace.files.delete);
  keep(workspace.files.restore);
  keep(workspace.files.purge);
  keep(workspace.files.setList);
  keep(workspace.files.saveLink);
  keep(workspace.write);
  keep(workspace.views.save);
  keep(workspace.views.remove);

  queryClient.setMutationDefaults([...MAKE_NOTE], {
    ...KEPT,
    mutationFn: async (note: NoteToMake) => await makeNote(client, note),
  });

  queryClient.setMutationDefaults([...FOLDER_WRITE], {
    ...KEPT,
    mutationFn: async (op: FolderOp) => await writeFolder(client, op),
  });
};

const isNoteToMake = (variables: unknown): variables is NoteToMake =>
  typeof variables === "object" && variables !== null && "id" in variables;

const makesNote = (id: string) => (mutation: Mutation) =>
  isNoteToMake(mutation.state.variables) && mutation.state.variables.id === id;

/** The mutations making this note on this device, for `isMutating` and `useIsMutating`. */
export const makingNote = (id: string) => ({
  mutationKey: [...MAKE_NOTE],
  predicate: makesNote(id),
});

/** Whether a note made on this device is still on its way to the workspace. */
export const isMakingNote = (queryClient: QueryClient, id: string) =>
  queryClient.isMutating(makingNote(id)) > 0;

/**
 * Shows a note made on this device before the workspace has it, so it opens offline; the
 * workspace's own row replaces it once the note lands.
 */
export const showMadeNote = (queryClient: QueryClient, orpc: V1Queries, note: NoteToMake) => {
  const row = madeNoteRow(note);
  const rowKey = orpc.workspace.files.row.queryKey({ input: { id: note.id } });
  const fileKey = orpc.workspace.files.get.queryKey({ input: { id: note.id } });

  if (queryClient.getQueryData(rowKey) === undefined) {
    queryClient.setQueryData(rowKey, row);
  }

  if (queryClient.getQueryData(fileKey) === undefined) {
    queryClient.setQueryData(fileKey, { ...row, blocks: [] });
  }
};

/** Keeps only writes waiting on a connection; reads refetch on their own. */
export const KEPT_WRITES: DehydrateOptions = {
  shouldDehydrateMutation: (mutation) => mutation.state.isPaused,
  shouldDehydrateQuery: () => false,
};
