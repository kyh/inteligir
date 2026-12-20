import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import type { NoteSynced } from "@repo/contract/workspace/held-note";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";
import type { QueryClient } from "@tanstack/query-core";

import type { V1Queries } from "./workspace-cache.ts";

// How long leaving a note waits for its typing to reach the server before asking.
export const HOLDS_ANSWER_MS = 5000;

export interface NoteMade {
  readonly title: string;
  readonly blocks: readonly WorkspaceBlock[];
}

interface Destination {
  readonly id: string;
  readonly opId?: string;
  readonly parentId: string | null;
}

export const createNote = async (client: V1Client, note: NoteMade, destination: Destination) => {
  const { file } = await client.workspace.files.create({
    ...destination,
    blocks: note.blocks.map((block) => ({ block, section: "note" })),
    savedAt: Date.now(),
    title: note.title,
  });

  return file.id;
};

/** A file's blocks, from the cache when the device is offline; null when it is gone. */
export const readBlocks = async (
  { workspace }: V1Queries,
  queryClient: QueryClient,
  id: string,
) => {
  const options = workspace.files.get.queryOptions({ input: { id } });

  try {
    const file = await queryClient.query({
      ...options,
      networkMode: "offlineFirst",
      retry: false,
      staleTime: 0,
    });

    return file.blocks.map(({ block }) => block);
  } catch (error) {
    if (isOrpcError(error) && error.code === NotFoundError.code) {
      return null;
    }

    const held = queryClient.getQueryData(options.queryKey);

    if (held === undefined) {
      throw error;
    }

    return held.blocks.map(({ block }) => block);
  }
};

export const syncNote = async (
  client: V1Client,
  fileId: string,
  update: Uint8Array,
  vector: Uint8Array,
) => {
  try {
    const synced = await client.workspace.files.syncBody({
      id: fileId,
      update: base64FromBytes(update),
      vector: base64FromBytes(vector),
    });

    return (
      synced.kind === "deleted"
        ? synced
        : {
            kind: synced.kind,
            update: bytesFromBase64(synced.update),
            vector: bytesFromBase64(synced.vector),
          }
    ) satisfies NoteSynced;
  } catch (error) {
    if (isOrpcError(error) && error.code === NotFoundError.code) {
      return { kind: "missing" } satisfies NoteSynced;
    }

    throw error;
  }
};
