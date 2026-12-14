import type { RouterUtils } from "@orpc/tanstack-query";
import { matchQuery } from "@tanstack/query-core";
import type { Mutation, MutationOptions, QueryClient, QueryKey } from "@tanstack/query-core";
import type { z } from "zod";

import type { libraryMovedSchema } from "@repo/contract/library/library-wire";
import { sharedFailure } from "@repo/contract/rpc/call-outcome";
import type { V1Client } from "@repo/contract/rpc/v1-contract";

export type V1Queries = RouterUtils<V1Client>;

export type ItemsMoved = ReadonlySet<string> | null;

type LibraryMoved = z.infer<typeof libraryMovedSchema>;

const QUERY_TRIES = 3;

export const LIBRARY_WRITES = { id: "library" };

const inLibraryQueue = (mutation: Mutation<unknown, unknown>) =>
  mutation.options.scope?.id === LIBRARY_WRITES.id;

type Settled = NonNullable<MutationOptions<unknown, unknown, unknown>["onSettled"]>;

export const libraryRefresh = ({ library }: V1Queries) => {
  const pending = new Set<QueryKey>();
  const listing = library.listing.key();
  const items = library.items.key();
  const rows = [listing, library.items.row.key()];

  const after = (queued: boolean, keys: readonly QueryKey[]) =>
    (async (_data, _error, _input, _held, { client }) => {
      for (const key of keys) {
        pending.add(key);
      }

      if (client.isMutating({ predicate: inLibraryQueue }) > (queued ? 1 : 0)) {
        return;
      }

      const reads = [...pending];
      pending.clear();
      await client.invalidateQueries({
        predicate: (query) => reads.some((queryKey) => matchQuery({ queryKey }, query)),
      });
    }) satisfies Settled;

  const queued = (keys: readonly QueryKey[]) => ({
    onSettled: after(true, keys),
    scope: LIBRARY_WRITES,
  });

  return {
    moved: queued(rows),
    retagged: queued([listing, items]),
    viewed: queued([library.listing.scopes.key()]),
    unqueued: { onSettled: after(false, rows) },
  };
};

const onceQueueEmpty = (queryClient: QueryClient, read: () => void) => {
  const waits = () => queryClient.isMutating({ predicate: inLibraryQueue }) > 0;

  if (!waits()) {
    read();

    return;
  }

  const stop = queryClient.getMutationCache().subscribe(() => {
    if (!waits()) {
      stop();
      read();
    }
  });
};

export const retryUnlessRefused = (failures: number, cause: Error) => {
  const kind = sharedFailure(cause)?.kind;

  return failures < QUERY_TRIES && (kind === "unreachable" || kind === "busy");
};

export const invalidateMoved = (
  { library }: V1Queries,
  queryClient: QueryClient,
  moved: LibraryMoved,
) => {
  const { items } = moved;

  const refresh = (part: "get" | "row") => {
    const procedure = library.items[part];

    if (items === "all") {
      void queryClient.invalidateQueries({ queryKey: procedure.key() });

      return;
    }

    for (const { id, seq } of items) {
      const key = procedure.queryKey({ input: { id } });

      if ((queryClient.getQueryData(key)?.seq ?? -1) < seq) {
        void queryClient.invalidateQueries({ exact: true, queryKey: key });
      }
    }
  };

  if (items === "all" || items.length > 0) {
    refresh("get");
    onceQueueEmpty(queryClient, () => {
      refresh("row");
      void queryClient.invalidateQueries({ queryKey: library.listing.key() });
      void queryClient.invalidateQueries({ queryKey: library.items.related.key() });
    });
  } else if (moved.tree) {
    onceQueueEmpty(queryClient, () => {
      void queryClient.invalidateQueries({ queryKey: library.listing.scopes.key() });
      void queryClient.invalidateQueries({ queryKey: library.listing.children.key() });
    });
  }

  if (moved.threads === "all" || moved.threads.length > 0) {
    void queryClient.invalidateQueries({ queryKey: library.agent.list.key() });
    void queryClient.invalidateQueries({ queryKey: library.agent.undoable.key() });
  }

  return items === "all" ? null : new Set(items.map(({ id }) => id));
};
