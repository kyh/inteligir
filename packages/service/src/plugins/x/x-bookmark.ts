import { headline } from "@repo/page-reader/headline";
import { escapeHtml } from "@repo/page-reader/html-text";
import { z } from "zod";

const linksSchema = z
  .object({
    urls: z
      .array(z.object({ expanded_url: z.string().optional(), url: z.string() }))
      .nullish()
      .transform((urls) => urls ?? []),
  })
  .default({ urls: [] });

/** A post as X answers it, of which a note takes this much. */
export const xPostSchema = z.object({
  article: z.object({ plain_text: z.string().optional(), title: z.string().optional() }).optional(),
  attachments: z.object({ media_keys: z.array(z.string()).default([]) }).optional(),
  created_at: z.string().optional(),
  entities: linksSchema,
  id: z.string().regex(/^\d+$/u),
  note_post: z.object({ entities: linksSchema, text: z.string() }).optional(),
  text: z.string(),
});

type XPost = z.infer<typeof xPostSchema>;

interface XMedia {
  readonly alt_text?: string | undefined;
  readonly media_key: string;
  readonly preview_image_url?: string | undefined;
  readonly url?: string | undefined;
}

/** A post waiting for the vault. */
export const waitingPostSchema = z.object({
  html: z.string(),
  published: z.string().optional(),
  title: z.string(),
});

export type WaitingPost = z.infer<typeof waitingPostSchema>;

const unescaped = (text: string) =>
  text.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

const ITS_OWN_MEDIA = /^https:\/\/(?:x|twitter)\.com\/[^/]+\/status\/\d+\/(?:photo|video)\/\d+$/u;

const linked = (html: string, urls: XPost["entities"]["urls"]) => {
  let shown = html;

  for (const { expanded_url: full, url } of urls) {
    const address = full ?? url;

    const link = ITS_OWN_MEDIA.test(address)
      ? ""
      : `<a href="${escapeHtml(address)}">${escapeHtml(address)}</a>`;

    shown = shown.replaceAll(escapeHtml(url), () => link);
  }

  return shown;
};

const paragraphs = (html: string) =>
  html
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => `<p>${line}</p>`)
    .join("");

const pictures = (post: XPost, media: readonly XMedia[]) => {
  const keys = new Set(post.attachments?.media_keys);

  return media.flatMap((item) => {
    const address = item.url ?? item.preview_image_url;

    return keys.has(item.media_key) && address !== undefined
      ? [`<p><img src="${escapeHtml(address)}" alt="${escapeHtml(item.alt_text ?? "")}"></p>`]
      : [];
  });
};

/** A post as the HTML its note is made from. X writes its text with `&amp;` and its like already. */
export const waitingPost = (post: XPost, media: readonly XMedia[]) => {
  const { entities, text } = post.note_post ?? post;
  const words = unescaped(text);
  const { plain_text: article, title } = post.article ?? {};

  return {
    html: [
      paragraphs(linked(escapeHtml(words), entities.urls)),
      article === undefined ? "" : paragraphs(escapeHtml(article)),
      ...pictures(post, media),
    ].join(""),
    published: post.created_at?.slice(0, 10),
    title: headline(title ?? words),
  } satisfies WaitingPost;
};
