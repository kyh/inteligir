import type { SavePageAsk, SavedPage } from "@repo/contract/rpc/vault-contract";
import { readPage } from "@repo/page-reader/read-page";

import { decodeText } from "./decode-text.ts";
import { keepImages } from "./keep-images.ts";
import type { PageFetch } from "./page-fetch.ts";

const MiB = 1024 * 1024;
const HTML_BYTES_MAX = 5 * MiB;
const ACCEPT = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
const HTML_TYPES: ReadonlySet<string | null> = new Set([
  null,
  "text/html",
  "application/xhtml+xml",
]);

/** Beside the note, so the vault can move the folder whole. */
const IMAGES_FOLDER = "images";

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

/**
 * What the vault keeps of a page. The article comes from what the sender had: its own Markdown, the
 * page as its browser showed it, or only the link, which is then read here. A page that can't be read
 * is still saved, as its link.
 */
export const webPage = async (fetch: PageFetch, ask: SavePageAsk) => {
  const { html, ...page } = ask;

  if (page.article !== "") {
    return { ...page, images: [] } satisfies SavedPage;
  }

  const source = html === undefined ? await fetchedHtml(fetch, ask.url) : { html, url: ask.url };

  if (source === null) {
    return { ...page, images: [] } satisfies SavedPage;
  }

  const { facts, images, markdown } = await readPage(source);
  const kept = await keepImages(fetch, images);
  const files = new Map([...kept.values()].map(({ bytes, name }) => [name, bytes]));

  return {
    ...page,
    article: markdown(
      new Map([...kept].map(([url, { name }]) => [url, `${IMAGES_FOLDER}/${name}`])),
    ),
    author: facts.author ?? undefined,
    description: filled(page.description, facts.description),
    images: [...files].map(([name, bytes]) => ({ data: bytes.toString("base64"), name })),
    published: facts.published ?? undefined,
    title: filled(page.title, facts.title) ?? "",
  } satisfies SavedPage;
};
