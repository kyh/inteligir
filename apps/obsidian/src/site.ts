import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { isORPCError, refusalText } from "@repo/contract/client/orpc-error";
import { SYNC_PATH } from "@repo/contract/paths";
import type { DeviceClient } from "@repo/contract/vault/device-contract";
import { requestUrl } from "obsidian";

import type { Offer } from "./connection.ts";

// WARNING: the site answers no other origin, so a plain fetch from Obsidian would be stopped.
const obsidianFetch = async (url: string, init: RequestInit) => {
  const request = new Request(url, init);

  const { arrayBuffer, headers, status } = await requestUrl({
    body: await request.arrayBuffer(),
    // WARNING: Android calls a request with no type a form, which the site can't read, even with nothing in it.
    contentType: request.headers.get("content-type") ?? "application/json",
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

/** What to do where a site is needed and there is none. */
export const NOT_CONNECTED = "Connect this vault to your site first, in the plugin's settings.";

/** What to do where search by meaning is needed and off. */
export const MEANING_OFF = "Search by meaning is off. Turn it on in the plugin's settings.";

/** Why the site gave no answer, in words for whoever asked. */
export const whyNoAnswer = (error: Error) => {
  const isOlder = isORPCError(error) && !error.defined && error.code === "NOT_FOUND";

  return isOlder
    ? "Your site is older than this plugin. Update the site to use this."
    : refusalText(error, "Couldn't reach the site. Try again in a moment.");
};
