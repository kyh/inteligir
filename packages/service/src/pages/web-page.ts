import { IMAGES_FOLDER } from "@repo/contract/vault/vault-schema";
import type { SavePageInput, SavedPage } from "@repo/contract/vault/vault-schema";
import type { NoteArticle } from "@repo/page-reader/note-article";
import { readPage } from "@repo/page-reader/read-page";

import { decodeText } from "./decode-text.ts";
import { keepImages } from "./keep-images.ts";
import type { PageFetch } from "./page-fetch.ts";
import { readXPost, xPostId } from "./x-post.ts";

const MiB = 1024 * 1024;
const HTML_BYTES_MAX = 5 * MiB;
const ACCEPT = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

const HTML_TYPES: ReadonlySet<string | null> = new Set([
  null,
  "text/html",
  "application/xhtml+xml",
]);

const fetchedHtml = async (fetch: PageFetch, url: string) => {
  const fetched = await fetch({
    accept: ACCEPT,
    maxBytes: HTML_BYTES_MAX,
    overflow: "truncate",
    url,
  });

  if (!fetched.ok || !HTML_TYPES.has(fetched.page.mediaType)) {
    return null;
  }

  return { html: decodeText(fetched.page.bytes, fetched.page.charset), url: fetched.page.url };
};

const filled = (given: string | undefined, read: string | null) =>
  given === undefined || given === "" ? (read ?? undefined) : given;

/** An article as the vault keeps it, its images beside it. */
export const keptArticle = async (fetch: PageFetch, { images, markdown }: NoteArticle) => {
  const kept = await keepImages(fetch, images);
  const files = new Map([...kept.values()].map(({ bytes, name }) => [name, bytes]));

  return {
    article: markdown(
      new Map([...kept].map(([url, { name }]) => [url, `${IMAGES_FOLDER}/${name}`])),
    ),
    images: [...files].map(([name, bytes]) => ({ data: bytes.toString("base64"), name })),
  } satisfies Partial<SavedPage>;
};

const fetchedPage = async (fetch: PageFetch, url: string) => {
  const postId = xPostId(url);

  if (postId !== null) {
    return await readXPost(fetch, postId);
  }

  const source = await fetchedHtml(fetch, url);

  return source === null ? null : await readPage(source);
};

/**
 * What the vault keeps of a page. The article comes from what the sender had: its own Markdown, the
 * page as its browser showed it, or only the link, which is then read here. A page that can't be read
 * is still saved, as its link.
 */
export const webPage = async (fetch: PageFetch, asked: SavePageInput) => {
  const { html, ...page } = asked;

  if (page.article !== "") {
    return { ...page, images: [] } satisfies SavedPage;
  }

  const shown = html === undefined ? null : await readPage({ html, url: asked.url });
  const read = shown ?? (await fetchedPage(fetch, asked.url));

  if (read === null) {
    return { ...page, images: [] } satisfies SavedPage;
  }

  const { facts } = read;

  return {
    ...page,
    ...(await keptArticle(fetch, read)),
    author: facts.author ?? undefined,
    description: filled(page.description, facts.description),
    published: facts.published ?? undefined,
    title: filled(page.title, facts.title) ?? "",
    url: read.url ?? page.url,
  } satisfies SavedPage;
};
