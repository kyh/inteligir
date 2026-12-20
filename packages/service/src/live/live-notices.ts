import { createHmac } from "node:crypto";

import { MOVED_EVENT } from "@repo/contract/workspace/workspace-wire";
import type { LiveNotices } from "@repo/contract/workspace/workspace-wire";

import { env } from "../env.ts";

// A notice says only that the workspace moved and to which head, never what moved, so a device
// reads the change over our own API. The channel is public, so its name is the secret: keyed by
// the auth secret, only a signed-in device, which reads it from `workspace.live`, can name it.
const TOPIC_SECRET = env.BETTER_AUTH_SECRET ?? "local-live-notices";

const topicOf = (accountId: string) =>
  `workspace:${createHmac("sha256", TOPIC_SECRET).update(accountId).digest("base64url")}`;

export const liveNoticesOf = (accountId: string) =>
  (env.SUPABASE_URL === undefined || env.SUPABASE_PUBLISHABLE_KEY === undefined
    ? null
    : {
        key: env.SUPABASE_PUBLISHABLE_KEY,
        topic: topicOf(accountId),
        url: env.SUPABASE_URL,
      }) satisfies LiveNotices | null;

// The socket devices open, which the workspace page's policy must let it call.
export const liveSocketOrigin = () =>
  env.SUPABASE_URL === undefined ? null : env.SUPABASE_URL.replace(/^http/u, "ws");

// Call after the write commits. Fire and forget: a lost notice costs a device at most the minute
// until its next ask, never a write.
export const tellMoved = (accountId: string, head: number) => {
  const url = env.SUPABASE_URL;
  const secret = env.SUPABASE_SECRET_KEY;

  if (url === undefined || secret === undefined) {
    return;
  }

  void fetch(`${url}/realtime/v1/api/broadcast`, {
    body: JSON.stringify({
      messages: [{ event: MOVED_EVENT, payload: { head }, topic: topicOf(accountId) }],
    }),
    headers: { apikey: secret, "content-type": "application/json" },
    method: "POST",
  })
    .then(async (response) => await response.body?.cancel())
    .catch(() => null);
};
