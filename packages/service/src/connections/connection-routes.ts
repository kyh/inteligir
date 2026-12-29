import { BOOKMARKS_PATH, LOGIN_PATH } from "@repo/contract/paths";

import { APP_URL } from "../auth/app-url.ts";
import { readSession } from "../auth/auth.ts";
import { env } from "../env.ts";
import { startBookmarkSync, syncDueBookmarks } from "./sync-bookmarks.ts";
import { letInByX } from "./x-connection.ts";

/**
 * The schedule's call. Anyone may make it: it brings nothing in before the next run is due, and
 * answers the same either way.
 */
export const handleSyncBookmarks = async () => {
  if (env.VERCEL_ENV !== "preview") {
    await syncDueBookmarks();
  }

  return new Response(null, { headers: { "cache-control": "no-store" }, status: 204 });
};

const sentTo = (path: string) =>
  new Response(null, {
    headers: {
      "cache-control": "no-store",
      location: `${APP_URL}${path}`,
      "referrer-policy": "no-referrer",
    },
    status: 303,
  });

/** Where X sends the owner back to. The page they left then says how it went. */
export const handleXCallback = async (request: Request) => {
  const session = await readSession(request.headers);

  if (session === null) {
    return sentTo(LOGIN_PATH);
  }

  const { id } = session.user;

  if (await letInByX(id, new URL(request.url).searchParams)) {
    startBookmarkSync(id);
  }

  return sentTo(BOOKMARKS_PATH);
};
