import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { SYNC_PATH } from "@repo/contract/paths";
import type { DeviceClient } from "@repo/contract/vault/device-contract";
import { requestUrl } from "obsidian";

import type { Offer } from "./connection.ts";

// WARNING: the site answers no other origin, so a plain fetch from Obsidian would be stopped.
const obsidianFetch = async (url: string, init: RequestInit) => {
  const request = new Request(url, init);

  const { arrayBuffer, headers, status } = await requestUrl({
    body: await request.arrayBuffer(),
    contentType: request.headers.get("content-type") ?? undefined,
    headers: Object.fromEntries(request.headers),
    method: request.method,
    throw: false,
    url,
  });

  return new Response(arrayBuffer, { headers, status });
};

export const siteClient = ({ key, site }: Offer) => {
  const client: DeviceClient = createORPCClient(
    new RPCLink({
      fetch: obsidianFetch,
      headers: { authorization: `Bearer ${key}` },
      origin: site,
      url: SYNC_PATH,
    }),
  );

  return client;
};
