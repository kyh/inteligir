import { QueryObserver } from "@tanstack/query-core";
import type { QueryClient } from "@tanstack/query-core";

import type { V1Client } from "@repo/contract/rpc/v1-contract";
import type { LiveNotices } from "@repo/contract/workspace/workspace-wire";

import { followRealtime } from "./live-notices.ts";
import type { FollowNotices } from "./live-notices.ts";
import { invalidateMoved } from "./workspace-cache.ts";
import type { FilesMoved, V1Queries } from "./workspace-cache.ts";

const BEAT_MS = 60_000;

interface WorkspaceChanges {
  readonly start: () => () => void;
  readonly poll: () => Promise<void>;
  readonly onFiles: (listener: (moved: FilesMoved) => void) => () => void;
}

interface WorkspaceChangesArgs {
  readonly client: V1Client;
  readonly queries: V1Queries;
  readonly queryClient: QueryClient;
  readonly follow?: FollowNotices;
}

// A device asks what moved when a change notice says the head moved past its own, every minute
// besides while in front, and at once on focus and reconnect.
export const createWorkspaceChanges = ({
  client,
  follow = followRealtime,
  queries,
  queryClient,
}: WorkspaceChangesArgs) => {
  const listeners = new Set<(moved: FilesMoved) => void>();
  const { changes } = queries.workspace;
  const held = changes.queryKey({ input: {} });

  const observer = new QueryObserver(
    queryClient,
    changes.queryOptions({
      input: {},
      queryFn: async ({ signal }) => {
        const after = queryClient.getQueryData(held)?.head;
        const answer = await client.workspace.changes({ after }, { signal });

        if (answer.moved !== null) {
          const files = invalidateMoved(queries, queryClient, answer.moved);

          if (files === null || files.size > 0) {
            for (const listener of listeners) {
              listener(files);
            }
          }
        }

        return answer;
      },
      refetchInterval: BEAT_MS,
      refetchIntervalInBackground: false,
      refetchOnReconnect: "always",
      refetchOnWindowFocus: "always",
      retry: false,
      staleTime: BEAT_MS,
    }),
  );

  const live = new QueryObserver(
    queryClient,
    queries.workspace.live.queryOptions({ gcTime: Infinity, staleTime: Infinity }),
  );

  const noticed = (head: number | null) => {
    if (head === null || queryClient.getQueryData(held)?.head !== head) {
      void observer.refetch();
    }
  };

  return {
    onFiles: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    poll: async () => {
      await observer.refetch();
    },
    start: () => {
      // oxlint-disable-next-line no-empty-function -- subscribing is the ask: each answer is applied as its read lands
      const unsubscribe = observer.subscribe(() => {});
      let unfollow: (() => void) | null = null;

      const listen = ({ data }: { readonly data: LiveNotices | null | undefined }) => {
        if (unfollow === null && data !== undefined && data !== null) {
          unfollow = follow(data, noticed);
        }
      };

      const unsubscribeLive = live.subscribe(listen);
      listen(live.getCurrentResult());

      return () => {
        unsubscribeLive();
        unfollow?.();
        unsubscribe();
      };
    },
  } satisfies WorkspaceChanges;
};
