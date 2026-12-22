import { skipToken } from "@tanstack/query-core";

import type {
  listedFileSchema,
  listingPageInputSchema,
} from "@repo/contract/workspace/workspace-wire";
import type { z } from "zod";

import { PAGE_MAX } from "@repo/contract/workspace/workspace-wire";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import type { ViewSource } from "@repo/contract/workspace/views";

import type { V1Queries } from "./workspace-cache.ts";
import { threadStream } from "./thread-stream.ts";

const REMINDERS_REFRESH_MS = 3_600_000;

export type ListedFile = z.infer<typeof listedFileSchema>;

export type ListingQuery = Omit<z.input<typeof listingPageInputSchema>, "cursor" | "limit">;

const LISTING_PAGE = 200;
const SEARCH_LIMIT = 20;

export const workspaceQueries = ({
  client,
  orpc,
}: {
  readonly client: V1Client;
  readonly orpc: V1Queries;
}) => ({
  threadEvents: threadStream({ client, orpc }),

  threads: () =>
    orpc.workspace.agent.list.queryOptions({
      input: {},
      queryFn: async ({ signal }) => {
        const threads = [];
        let cursor: number | undefined;

        do {
          const page = await client.workspace.agent.list({ cursor, limit: PAGE_MAX }, { signal });
          threads.push(...page.threads);
          cursor = page.cursor ?? undefined;
        } while (cursor !== undefined);

        return { cursor: null, threads };
      },
    }),

  body: (id: string) => orpc.workspace.files.get.queryOptions({ input: { id } }),

  children: (parentId: string | null) =>
    orpc.workspace.listing.children.queryOptions({ input: { parentId } }),

  file: (id: string) => orpc.workspace.files.row.queryOptions({ input: { id } }),

  related: (id: string) => orpc.workspace.files.related.queryOptions({ input: { id } }),

  versions: (id: string) => orpc.workspace.files.versions.queryOptions({ input: { id } }),
  publication: (id: string) => orpc.workspace.files.publication.queryOptions({ input: { id } }),
  attachments: (id: string) => orpc.workspace.files.attachments.queryOptions({ input: { id } }),

  listing: (query: ListingQuery & { readonly limit?: number }) =>
    orpc.workspace.listing.page.infiniteOptions({
      getNextPageParam: (last) => last.cursor,
      initialPageParam: undefined,
      input: (cursor: number | undefined) => ({
        ...query,
        cursor,
        limit: query.limit ?? LISTING_PAGE,
      }),
      placeholderData: (previous) => (previous?.pages.at(-1)?.total === 0 ? undefined : previous),
    }),

  scopes: () => orpc.workspace.listing.scopes.queryOptions(),

  aiReading: () => orpc.workspace.aiReading.status.queryOptions(),
  automations: () => orpc.workspace.automations.list.queryOptions(),
  properties: () => orpc.workspace.properties.list.queryOptions(),

  viewRows: (source: ViewSource) => orpc.workspace.views.rows.queryOptions({ input: { source } }),

  search: (words: string) =>
    orpc.workspace.listing.page.queryOptions({
      input: words === "" ? skipToken : { limit: SEARCH_LIMIT, scope: { kind: "all" }, words },
      placeholderData: (previous) => (previous?.files.length === 0 ? undefined : previous),
    }),

  // asked again each hour too, so a device left open schedules the next day's reminders
  reminders: () =>
    orpc.workspace.listing.reminders.queryOptions({ refetchInterval: REMINDERS_REFRESH_MS }),

  titles: () => orpc.workspace.listing.titles.queryOptions(),

  undoable: (threadId: string) =>
    orpc.workspace.agent.undoable.queryOptions({ input: { threadId } }),
});
