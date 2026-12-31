import type { SavePageInput } from "@repo/contract/vault/vault-schema";
import { parse, stringify } from "yaml";
import { z } from "zod";

import type { KeptImage } from "./kept-image.ts";

/** A page as the vault keeps it. */
export interface SavedPage extends Omit<SavePageInput, "html"> {
  readonly author?: string | undefined;
  readonly images: readonly KeptImage[];
  readonly published?: string | undefined;
}

export const BOOKMARKS_FOLDER = "Bookmarks";

/** Beside the note, which names an image `images/<name>`. */
export const IMAGES_FOLDER = "images";

const TITLE_MAX = 120;

const FRONTMATTER = /^---\r?\n(?<yaml>[\s\S]*?)\r?\n---(?:\r?\n|$)/u;

const TRACKING = /^(?:utm_\w+|fbclid|gclid|igshid|mc_cid|mc_eid)$/u;

/** One spelling of a link, so a page saved twice is one note. */
export const normalLink = (url: string) => {
  const parsed = new URL(url);

  const tracking = [...parsed.searchParams.keys()].filter((name) => TRACKING.test(name));

  for (const name of tracking) {
    parsed.searchParams.delete(name);
  }

  return parsed.href;
};

const linkSchema = z.object({ url: z.string() });

/** The link a note's properties say it was saved from. */
export const linkIn = (text: string) => {
  const yaml = FRONTMATTER.exec(text)?.groups?.yaml;

  if (yaml === undefined) {
    return null;
  }

  try {
    const link = linkSchema.safeParse(parse(yaml));

    return link.success && URL.canParse(link.data.url) ? normalLink(link.data.url) : null;
  } catch {
    return null;
  }
};

/** What a file called `text` is named, with nothing in it a file or a link can't hold. Empty when that is all of it. */
export const fileNameOf = (text: string) =>
  text
    .normalize("NFC")
    .replaceAll(/[\\/:*?"<>|#^[\]\p{Cc}]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .replace(/^[. ]+/u, "")
    .slice(0, TITLE_MAX)
    .replace(/[\uD800-\uDBFF]$/u, "")
    .replace(/[. ]+$/u, "");

/** What a page's note is called, with no extension. */
export const noteNameOf = ({ title, url }: SavedPage) => {
  const { hostname, pathname } = new URL(url);

  return fileNameOf(title) || fileNameOf(`${hostname} ${pathname}`) || hostname;
};

const bodyOf = ({ article }: SavedPage) => {
  const text = article.trim();

  return text === "" ? "" : `\n${text}\n`;
};

/**
 * What a note that holds only its properties takes from the page: one saved when the page couldn't
 * be read. Null when it holds more, or the page brings nothing.
 */
export const filledNote = (text: string, page: SavedPage) => {
  const body = bodyOf(page);

  return body === "" || text.replace(FRONTMATTER, "").trim() !== "" ? null : body;
};

export const noteOf = (page: SavedPage, link: string) => {
  const properties = {
    url: link,
    title: page.title === "" ? undefined : page.title,
    author: page.author,
    published: page.published,
    description: page.description,
    saved: (page.savedAt ?? new Date().toISOString()).slice(0, 10),
    tags: page.tags.length === 0 ? undefined : page.tags,
  };

  return `---\n${stringify(properties, { keepUndefined: false, lineWidth: 0 })}---\n${bodyOf(page)}`;
};
