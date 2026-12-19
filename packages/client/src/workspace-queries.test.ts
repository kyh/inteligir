import { createORPCClient, DynamicLink } from "@orpc/client";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/query-core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import type { V1Client } from "@repo/contract/rpc/v1-contract";

import { workspaceQueries } from "./workspace-queries.ts";

const asked = z.object({ cursor: z.number().optional(), limit: z.number() });

const device = (answer: (input: z.infer<typeof asked>) => object) => {
  const client = createORPCClient<V1Client>(
    new DynamicLink((_options, _path, input) => ({
      call: async () => await Promise.resolve(answer(asked.parse(input))),
    })),
  );

  const queries = workspaceQueries({ client, orpc: createTanstackQueryUtils(client) });

  return { queries, queryClient: new QueryClient() };
};

describe("the agent's conversations as every device reads them", () => {
  it("reads every thread of the account, a page after a page", async () => {
    const { queries, queryClient } = device(({ cursor }) =>
      cursor === undefined
        ? { cursor: 1, threads: [{ id: "a" }] }
        : { cursor: null, threads: [{ id: "b" }] },
    );

    const read = await queryClient.query(queries.threads());
    assert.deepStrictEqual(
      read.threads.map((row) => row.id),
      ["a", "b"],
    );
  });
});

it("follows the server cursor without changing either device’s page size", async () => {
  const scope = { kind: "all" } as const;

  for (const filter of [{ scope, limit: 100 }, { scope }]) {
    const pages: z.infer<typeof asked>[] = [];

    const { queries, queryClient } = device((input) => {
      pages.push(input);

      return { cursor: input.cursor === undefined ? 362 : null, items: [], total: 2 };
    });

    const options = queries.listing(filter);
    const observer = new InfiniteQueryObserver(queryClient, options);
    await observer.refetch();
    const last = await observer.fetchNextPage();
    assert.strictEqual(last.hasNextPage, false);
    assert.deepStrictEqual(
      pages.map((page) => [page.cursor, page.limit]),
      [
        [undefined, filter.limit ?? 200],
        [362, filter.limit ?? 200],
      ],
    );
  }
});
