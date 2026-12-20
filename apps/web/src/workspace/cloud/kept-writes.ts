import { installOfflineWrites, KEPT_WRITES } from "@repo/client/offline-writes";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { QueryClient } from "@tanstack/react-query";
import { persistQueryClient } from "@tanstack/react-query-persist-client";

import type { CloudWire } from "./v1.ts";

const KEPT_WRITES_KEY = "inteligir:kept-writes";

// A write waits this long for a connection before the tab lets it go.
const KEPT_WRITES_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Keeps the writes waiting on a connection in this browser, so a reload or a closed tab loses
 * none, and sends the ones an earlier visit kept.
 */
export const keepWrites = (queryClient: QueryClient, { client, orpc }: CloudWire) => {
  installOfflineWrites(queryClient, client, orpc);

  const [, restored] = persistQueryClient({
    dehydrateOptions: KEPT_WRITES,
    maxAge: KEPT_WRITES_MS,
    persister: createAsyncStoragePersister({ key: KEPT_WRITES_KEY, storage: window.localStorage }),
    queryClient,
  });

  void (async () => {
    await restored;
    await queryClient.resumePausedMutations();
  })();
};

export const forgetKeptWrites = () => {
  window.localStorage.removeItem(KEPT_WRITES_KEY);
};
