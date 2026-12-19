import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { HeldNote, NoteSave, NoteSaved } from "@repo/contract/workspace/held-note";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { BlobMissingError, isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";
import type { QueryClient } from "@tanstack/query-core";

import type { V1Queries } from "./workspace-cache.ts";

type ItemAnswer = Awaited<ReturnType<V1Client["workspace"]["items"]["get"]>>;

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
  const { item } = await client.workspace.items.create({
    ...destination,
    blocks: note.blocks.map((block) => ({ block, section: "note" })),
    savedAt: Date.now(),
    title: note.title,
  });

  return item.id;
};

export const noteStanding = (item: Pick<ItemAnswer, "fields" | "bodyVersion">) => ({
  deleted: item.fields.deletedAt !== null,
  version: item.bodyVersion,
});

const heldOf = (item: ItemAnswer) =>
  ({
    blocks: item.blocks,
    ...noteStanding(item),
    title: item.fields.title,
  }) satisfies HeldNote;

export const readNote = async ({ workspace }: V1Queries, queryClient: QueryClient, id: string) => {
  const options = workspace.items.get.queryOptions({ input: { id } });

  try {
    return heldOf(
      await queryClient.query({
        ...options,
        networkMode: "offlineFirst",
        retry: false,
        staleTime: 0,
      }),
    );
  } catch (error) {
    if (isOrpcError(error) && error.code === NotFoundError.code) {
      return null;
    }

    const held = queryClient.getQueryData(options.queryKey);

    if (held === undefined) {
      throw error;
    }

    return heldOf(held);
  }
};

export const saveNote = async (client: V1Client, save: NoteSave) => {
  try {
    const saved = await client.workspace.items.saveBody({ ...save, blocks: [...save.blocks] });

    return (
      saved.kind === "saved" ? { kind: "saved", version: saved.version } : { kind: saved.kind }
    ) satisfies NoteSaved;
  } catch (error) {
    if (isOrpcError(error) && error.code === NotFoundError.code) {
      return { kind: "missing" } satisfies NoteSaved;
    }

    if (isOrpcError(error) && error.code === BlobMissingError.code) {
      return { kind: "file-missing" } satisfies NoteSaved;
    }

    throw error;
  }
};
