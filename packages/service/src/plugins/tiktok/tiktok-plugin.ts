import type { TikTokLink } from "@repo/contract/plugins/plugins-schema";
import { VIDEO_LINK } from "@repo/contract/plugins/plugins-schema";

import { webPage } from "../../pages/web-page.ts";
import { addBookmarks, ATTEMPTS_MAX } from "../bookmark-queue.ts";
import type { BookmarkPlugin } from "../plugin.ts";

/** Favorite videos, from the file TikTok gives a person of their data. */
export const tiktokPlugin: BookmarkPlugin = {
  page: async (fetch, item) => {
    const page = await webPage(fetch, {
      article: "",
      savedAt: item.bookmarkedAt?.toISOString(),
      tags: [],
      title: "",
      url: item.url,
    });

    if (page.article === "" && item.attempts < ATTEMPTS_MAX - 1) {
      throw new Error("TikTok didn't show the video");
    }

    return page;
  },
  source: "tiktok",
};

const oldestFirst = (a: TikTokLink, b: TikTokLink) =>
  (a.bookmarkedAt ?? "").localeCompare(b.bookmarkedAt ?? "");

/** A file's favorites are all from before, so none of them starts a workflow. */
export const addTikTokLinks = async (userId: string, links: readonly TikTokLink[]) =>
  await addBookmarks(
    userId,
    "tiktok",
    links.toSorted(oldestFirst).flatMap(({ bookmarkedAt, url }) => {
      const externalId = VIDEO_LINK.exec(url)?.groups?.id;

      return externalId === undefined
        ? []
        : [
            {
              bookmarkedAt: bookmarkedAt === null ? null : new Date(bookmarkedAt),
              externalId,
              isOld: true,
              url,
            },
          ];
    }),
  );
