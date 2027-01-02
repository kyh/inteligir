import { raindropTokenInput } from "@repo/contract/plugins/plugins-schema";
import { escapeHtml } from "@repo/page-reader/html-text";
import { noteArticle } from "@repo/page-reader/note-article";
import { z } from "zod";

import { webPage } from "../../pages/web-page.ts";
import { keepConnection, readConnection, readSecrets } from "../connection-store.ts";
import { findNew } from "../find-new.ts";
import type { ConnectedPlugin } from "../plugin.ts";
import { RAINDROPS_A_PAGE, readRaindropAccount, readRaindrops } from "./raindrop-api.ts";

const PAGES_MAX = 20;

const TAGS_MAX = 100;

const TITLE_MAX = 1000;

const DESCRIPTION_MAX = 2000;

const waitingRaindropSchema = z.object({
  description: z.string(),
  note: z.string(),
  tags: z.array(z.string()),
  title: z.string(),
});

type WaitingRaindrop = z.infer<typeof waitingRaindropSchema>;

const isWebLink = (link: string) => URL.canParse(link) && /^https?:$/u.test(new URL(link).protocol);

const ownWords = async (note: string, url: string) => {
  const paragraphs = note
    .split(/\n+/u)
    .filter((line) => line.trim() !== "")
    .map((line) => `<p>${escapeHtml(line)}</p>`);

  const { markdown } = await noteArticle(paragraphs.join(""), url);

  return markdown(new Map());
};

/** Keeps a token of the person's own once Raindrop takes it. Throws a `PluginRefusalError` when it doesn't. */
export const connectRaindrop = async (userId: string, token: string) => {
  const account = await readRaindropAccount(token);
  await keepConnection(userId, "raindrop", { token }, { account, problem: null });
};

/** What a person saves in Raindrop, read with the test token of an app of their own. */
export const raindropPlugin: ConnectedPlugin = {
  find: async (userId) => {
    const known = await readConnection(userId, "raindrop");
    const secrets = await readSecrets(userId, "raindrop", raindropTokenInput);

    if (known === null || known.account === null || secrets === null) {
      return null;
    }

    return await findNew(userId, "raindrop", {
      pagesMax: PAGES_MAX,
      read: async (next = "0") => {
        const page = Number(next);
        const items = await readRaindrops(secrets.token, page);

        return {
          found: items
            .filter(({ link }) => isWebLink(link))
            .map(({ _id: id, created, excerpt: description, link, note, tags, title }) => ({
              bookmarkedAt: new Date(created),
              externalId: String(id),
              post: { description, note, tags, title } satisfies WaitingRaindrop,
              url: link,
            })),
          next: items.length < RAINDROPS_A_PAGE ? undefined : String(page + 1),
        };
      },
    });
  },
  page: async (fetch, item) => {
    const { description, note, tags, title } = waitingRaindropSchema.parse(item.post);

    const page = await webPage(fetch, {
      article: "",
      description: description === "" ? undefined : description.slice(0, DESCRIPTION_MAX),
      savedAt: item.bookmarkedAt?.toISOString(),
      tags: tags.slice(0, TAGS_MAX),
      title: title.slice(0, TITLE_MAX),
      url: item.url,
    });

    const own = await ownWords(note, item.url);

    return { ...page, article: [own, page.article].filter((part) => part !== "").join("\n\n") };
  },
  source: "raindrop",
};
