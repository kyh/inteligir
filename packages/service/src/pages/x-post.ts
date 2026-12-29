import { headline } from "@repo/page-reader/headline";
import { noteArticle } from "@repo/page-reader/note-article";
import { z } from "zod";

import { decodeText } from "./decode-text.ts";
import type { PageFetch } from "./page-fetch.ts";

const POST_PAGE =
  /^https?:\/\/(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/(?:i\/web|\w+)\/status\/(?<id>\d+)/u;

const EMBED_BYTES_MAX = 100_000;

const embedSchema = z.object({
  author_name: z.string(),
  html: z.string(),
  url: z.string().regex(POST_PAGE),
});

const EMBEDDED = /<p\b[^>]*>(?<text>[\s\S]*)<\/p>(?:&mdash;|—)/u;

/** The number of the X post a link opens, or null for any other page. */
export const xPostId = (url: string) => POST_PAGE.exec(url)?.groups?.id ?? null;

/** A post's address when its author isn't known. */
export const xPostUrl = (id: string) => `https://x.com/i/status/${id}`;

/** What X tells anyone of a post, for showing it on another site. Null for a private or deleted one. */
export const fetchXEmbed = async (fetch: PageFetch, id: string) => {
  const query = new URLSearchParams({ dnt: "1", omit_script: "1", url: xPostUrl(id) });

  const fetched = await fetch({
    accept: "application/json",
    maxBytes: EMBED_BYTES_MAX,
    overflow: "refuse",
    url: `https://publish.x.com/oembed?${query.toString()}`,
  });

  if (!fetched.ok) {
    return null;
  }

  try {
    const embed = embedSchema.parse(
      JSON.parse(decodeText(fetched.page.bytes, fetched.page.charset)),
    );

    return {
      author: embed.author_name,
      html: EMBEDDED.exec(embed.html)?.groups?.text ?? "",
      url: embed.url,
    };
  } catch {
    return null;
  }
};

const textOf = (html: string) =>
  html
    .replaceAll(/<br\s*\/?>/gu, "\n")
    .replaceAll(/<[^>]*>/gu, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");

/** A post read by its link alone: its text, up to where X cuts a long one, and no pictures. */
export const readXPost = async (fetch: PageFetch, id: string) => {
  const embed = await fetchXEmbed(fetch, id);

  if (embed === null || embed.html === "") {
    return null;
  }

  return {
    facts: {
      author: embed.author,
      description: null,
      published: null,
      title: headline(textOf(embed.html)) || `Post by ${embed.author}`,
    },
    url: embed.url,
    ...(await noteArticle(`<p>${embed.html}</p>`, embed.url)),
  };
};
