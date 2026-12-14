import { skipToken } from "@tanstack/query-core";

import type { listedItemSchema, listingPageInputSchema } from "@repo/contract/library/library-wire";
import type { z } from "zod";

import { PAGE_MAX } from "@repo/contract/library/library-wire";
import type { V1Client } from "@repo/contract/rpc/v1-contract";

import type { V1Queries } from "./library-cache.ts";
import { threadStream } from "./thread-stream.ts";

export type ListedItem = z.infer<typeof listedItemSchema>;

export type ListingQuery = Omit<z.input<typeof listingPageInputSchema>, "cursor" | "limit">;

const LISTING_PAGE = 200;
const SEARCH_LIMIT = 20;

export const libraryQueries = ({
  client,
  orpc,
}: {
  readonly client: V1Client;
  readonly orpc: V1Queries;
}) => ({
  threadEvents: threadStream({ client, orpc }),

  threads: () =>
    orpc.library.agent.list.queryOptions({
      input: {},
      queryFn: async ({ signal }) => {
        const threads = [];
        let cursor: number | undefined;

        do {
          const page = await client.library.agent.list({ cursor, limit: PAGE_MAX }, { signal });
          threads.push(...page.threads);
          cursor = page.cursor ?? undefined;
        } while (cursor !== undefined);

        return { cursor: null, threads };
      },
    }),

  body: (id: string) => orpc.library.items.get.queryOptions({ input: { id } }),

  children: (parentId: string | null) =>
    orpc.library.listing.children.queryOptions({ input: { parentId } }),

  item: (id: string) => orpc.library.items.row.queryOptions({ input: { id } }),

  related: (id: string) => orpc.library.items.related.queryOptions({ input: { id } }),

  listing: (query: ListingQuery & { readonly limit?: number }) =>
    orpc.library.listing.page.infiniteOptions({
      getNextPageParam: (last) => last.cursor,
      initialPageParam: undefined,
      input: (cursor: number | undefined) => ({
        ...query,
        cursor,
        limit: query.limit ?? LISTING_PAGE,
      }),
      placeholderData: (previous) => (previous?.pages.at(-1)?.total === 0 ? undefined : previous),
    }),

  scopes: () => orpc.library.listing.scopes.queryOptions(),

  search: (words: string) =>
    orpc.library.listing.page.queryOptions({
      input: words === "" ? skipToken : { limit: SEARCH_LIMIT, scope: { kind: "all" }, words },
      placeholderData: (previous) => (previous?.items.length === 0 ? undefined : previous),
    }),

  titles: () => orpc.library.listing.titles.queryOptions(),

  undoable: (threadId: string) => orpc.library.agent.undoable.queryOptions({ input: { threadId } }),
});
