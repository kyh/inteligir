import type { RouterUtils } from "@orpc/tanstack-query";
import { matchQuery } from "@tanstack/query-core";
import type { Mutation, MutationOptions, QueryClient, QueryKey } from "@tanstack/query-core";
import type { z } from "zod";

import type { workspaceMovedSchema } from "@repo/contract/workspace/workspace-wire";
import { sharedFailure } from "@repo/contract/rpc/call-outcome";
import type { V1Client } from "@repo/contract/rpc/v1-contract";

export type V1Queries = RouterUtils<V1Client>;

export type FilesMoved = ReadonlySet<string> | null;

type WorkspaceMoved = z.infer<typeof workspaceMovedSchema>;

const QUERY_TRIES = 3;

export const WORKSPACE_WRITES = { id: "workspace" };

const inWorkspaceQueue = (mutation: Mutation<unknown, unknown>) =>
  mutation.options.scope?.id === WORKSPACE_WRITES.id;

type Settled = NonNullable<MutationOptions<unknown, unknown, unknown>["onSettled"]>;

export const workspaceRefresh = ({ workspace }: V1Queries) => {
  const pending = new Set<QueryKey>();
  const listing = workspace.listing.key();
  const rows = [listing, workspace.files.row.key(), workspace.views.rows.key()];

  const after = (queued: boolean, keys: readonly QueryKey[]) =>
    (async (_data, _error, _input, _held, { client }) => {
      for (const key of keys) {
        pending.add(key);
      }

      if (client.isMutating({ predicate: inWorkspaceQueue }) > (queued ? 1 : 0)) {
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
    scope: WORKSPACE_WRITES,
  });

  return {
    moved: queued(rows),
    viewed: queued([workspace.listing.scopes.key()]),
    // A property's change moves values on files too, so every read of them goes again.
    typed: queued([...rows, workspace.properties.list.key(), workspace.files.get.key()]),
    unqueued: { onSettled: after(false, rows) },
  };
};

/** Reads once no write waits in the workspace's queue, so an answer never hides one still to go. */
export const onceQueueEmpty = (queryClient: QueryClient, read: () => void) => {
  const waits = () => queryClient.isMutating({ predicate: inWorkspaceQueue }) > 0;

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
  { workspace }: V1Queries,
  queryClient: QueryClient,
  moved: WorkspaceMoved,
) => {
  const { files } = moved;

  const refresh = (part: "get" | "row") => {
    const procedure = workspace.files[part];

    if (files === "all") {
      void queryClient.invalidateQueries({ queryKey: procedure.key() });

      return;
    }

    for (const { id, seq } of files) {
      const key = procedure.queryKey({ input: { id } });

      if ((queryClient.getQueryData(key)?.seq ?? -1) < seq) {
        void queryClient.invalidateQueries({ exact: true, queryKey: key });
      }
    }
  };

  if (files === "all" || files.length > 0) {
    refresh("get");
    onceQueueEmpty(queryClient, () => {
      refresh("row");
      void queryClient.invalidateQueries({ queryKey: workspace.listing.key() });
      void queryClient.invalidateQueries({ queryKey: workspace.files.related.key() });
      void queryClient.invalidateQueries({ queryKey: workspace.files.attachments.key() });
      void queryClient.invalidateQueries({ queryKey: workspace.views.rows.key() });
      void queryClient.invalidateQueries({ queryKey: workspace.properties.list.key() });
    });
  } else if (moved.tree) {
    onceQueueEmpty(queryClient, () => {
      void queryClient.invalidateQueries({ queryKey: workspace.listing.scopes.key() });
      void queryClient.invalidateQueries({ queryKey: workspace.listing.children.key() });
      void queryClient.invalidateQueries({ queryKey: workspace.views.rows.key() });
      void queryClient.invalidateQueries({ queryKey: workspace.properties.list.key() });
    });
  }

  if (moved.tree) {
    void queryClient.invalidateQueries({ queryKey: workspace.aiReading.key() });
    void queryClient.invalidateQueries({ queryKey: workspace.automations.key() });
  }

  if (moved.threads === "all" || moved.threads.length > 0) {
    void queryClient.invalidateQueries({ queryKey: workspace.agent.list.key() });
    void queryClient.invalidateQueries({ queryKey: workspace.agent.undoable.key() });
  }

  return files === "all" ? null : new Set(files.map(({ id }) => id));
};
