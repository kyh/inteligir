import { z } from "zod";

import { headline } from "./headline.ts";
import { escapeHtml } from "./html-text.ts";
import { parsePage } from "./linkedom-page.ts";
import type { PageFacts } from "./page-facts.ts";

const VIDEO_PAGE =
  /^https:\/\/(?:[\w-]+\.)*tiktokv?\.com\/(?:[^?#]*\/)?(?:video|photo)\/(?<id>\d+)/u;

/** The number of the TikTok video a link opens, or null for any other page. */
export const tiktokVideoId = (url: string) => VIDEO_PAGE.exec(url)?.groups?.id ?? null;

const itemSchema = z.object({
  author: z.object({ nickname: z.string(), uniqueId: z.string().regex(/^[\w.-]+$/u) }),
  createTime: z.coerce.number(),
  desc: z.string(),
  id: z.string(),
  imagePost: z
    .object({
      images: z.array(z.object({ imageURL: z.object({ urlList: z.array(z.string()) }) })),
    })
    .optional(),
  video: z.object({ cover: z.string().optional() }).optional(),
});

type Item = z.infer<typeof itemSchema>;

const dataSchema = z.object({
  __DEFAULT_SCOPE__: z.object({
    "webapp.video-detail": z.object({ itemInfo: z.object({ itemStruct: itemSchema }) }),
  }),
});

const itemIn = (html: string) => {
  const data = parsePage(html).querySelector("#__UNIVERSAL_DATA_FOR_REHYDRATION__")?.textContent;

  try {
    const read = dataSchema.safeParse(JSON.parse(data ?? ""));

    return read.success
      ? read.data.__DEFAULT_SCOPE__["webapp.video-detail"].itemInfo.itemStruct
      : null;
  } catch {
    return null;
  }
};

const picturesOf = ({ imagePost, video }: Item) =>
  imagePost === undefined
    ? [video?.cover ?? ""]
    : imagePost.images.map(({ imageURL }) => imageURL.urlList[0] ?? "");

/** A TikTok video as its caption and its cover, or null when the page doesn't tell of that video. */
export const tiktokVideo = (html: string, id: string) => {
  const item = itemIn(html);

  if (item === null || item.id !== id) {
    return null;
  }

  const caption = item.desc
    .split("\n")
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");

  const pictures = picturesOf(item)
    .filter((url) => url !== "")
    .map((url) => `<p><img src="${escapeHtml(url)}" alt=""></p>`)
    .join("");

  const facts: PageFacts = {
    author: item.author.nickname === "" ? item.author.uniqueId : item.author.nickname,
    description: null,
    published: new Date(item.createTime * 1000).toISOString().slice(0, 10),
    title: headline(item.desc) || `TikTok by ${item.author.uniqueId}`,
  };

  const kind = item.imagePost === undefined ? "video" : "photo";

  return {
    facts,
    html: `${caption}${pictures}`,
    url: `https://www.tiktok.com/@${item.author.uniqueId}/${kind}/${id}`,
  };
};
