import { noteArticle } from "@repo/page-reader/note-article";

import { keptArticle } from "../../pages/web-page.ts";
import { fetchXEmbed, xPostUrl } from "../../pages/x-post.ts";
import { findNew } from "../find-new.ts";
import type { ConnectedPlugin } from "../plugin.ts";
import { readXBookmarks } from "./x-api.ts";
import { waitingPost, waitingPostSchema } from "./x-bookmark.ts";
import { xSignIn } from "./x-connection.ts";

const PAGES_MAX = 10;

const FIRST_PAGE = 100;

// WARNING: X charges once a day for each post a page answers, new or not.
const PAGE = 20;

/** The posts a person bookmarks on X, through a developer app of their own. */
export const xPlugin: ConnectedPlugin = {
  find: async (userId, isFirst) => {
    const signIn = await xSignIn(userId);

    if (signIn === null) {
      return null;
    }

    return await findNew(userId, "x", {
      pagesMax: PAGES_MAX,
      read: async (next) => {
        const count = isFirst ? FIRST_PAGE : PAGE;
        const { data, includes, meta } = await readXBookmarks({ ...signIn, count, next });

        return {
          found: data.map((post) => ({
            externalId: post.id,
            post: waitingPost(post, includes.media),
            url: xPostUrl(post.id),
          })),
          next: meta.next_token,
        };
      },
    });
  },
  page: async (fetch, item) => {
    const { html, published, title } = waitingPostSchema.parse(item.post);
    const embed = await fetchXEmbed(fetch, item.externalId);
    const url = embed?.url ?? item.url;

    return {
      ...(await keptArticle(fetch, await noteArticle(html, url))),
      author: embed?.author,
      published,
      tags: [],
      title: title === "" ? `Post by ${embed?.author ?? "someone on X"}` : title,
      url,
    };
  },
  source: "x",
};
