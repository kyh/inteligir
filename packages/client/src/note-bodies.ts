import type { HeldNote, NoteSave, NoteSaved } from "@repo/contract/library/held-note";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { BlobMissingError, isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";
import type { QueryClient } from "@tanstack/query-core";

import type { V1Queries } from "./library-cache.ts";

type ItemAnswer = Awaited<ReturnType<V1Client["library"]["items"]["get"]>>;

export const HOLDS_ANSWER_MS = 5000;

const heldOf = (item: ItemAnswer) =>
  ({
    blocks: item.blocks,
    deleted: item.fields.deletedAt !== null,
    title: item.fields.title,
    version: item.bodyVersion,
  }) satisfies HeldNote;

export const readNote = async ({ library }: V1Queries, queryClient: QueryClient, id: string) => {
  const options = library.items.get.queryOptions({ input: { id } });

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
    const saved = await client.library.items.saveBody({ ...save, blocks: [...save.blocks] });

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
