import type { SavedPage } from "@repo/contract/vault/vault-schema";
import { parse, stringify } from "yaml";
import { z } from "zod";

import type { VaultFiles } from "../vault/vault-files.ts";

const BOOKMARKS_FOLDER = "Bookmarks";

const TITLE_MAX = 120;

const FRONTMATTER = /^---\r?\n(?<yaml>[\s\S]*?)\r?\n---(?:\r?\n|$)/u;

const TRACKING = /^(?:utm_\w+|fbclid|gclid|igshid|mc_cid|mc_eid)$/u;

/** One spelling of a link, so a page saved twice is one note. */
export const normalLink = (url: string) => {
  const parsed = new URL(url);

  for (const name of parsed.searchParams.keys().toArray()) {
    if (TRACKING.test(name)) {
      parsed.searchParams.delete(name);
    }
  }

  return parsed.href;
};

const linkSchema = z.object({ url: z.string() });

const linkIn = (text: string) => {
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

const linkOf = (files: VaultFiles, notePath: string) => {
  try {
    return linkIn(files.readText(notePath).text);
  } catch {
    return null;
  }
};

/** The note in the bookmarks folder that already holds a link. */
export const findSaved = (files: VaultFiles, link: string) => {
  for (const file of files.list()) {
    const bookmark = file.path.startsWith(`${BOOKMARKS_FOLDER}/`) && file.path.endsWith(".md");

    if (bookmark && linkOf(files, file.path) === link) {
      return file.path;
    }
  }

  return null;
};

const fileNameOf = (text: string) =>
  text
    .normalize("NFC")
    .replaceAll(/[\\/:*?"<>|#^[\]\p{Cc}]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .replace(/^[. ]+/u, "")
    .slice(0, TITLE_MAX)
    .replace(/[\uD800-\uDBFF]$/u, "")
    .replace(/[. ]+$/u, "");

const nameFor = ({ title, url }: SavedPage) => {
  const { hostname, pathname } = new URL(url);

  return fileNameOf(title) || fileNameOf(`${hostname} ${pathname}`) || hostname;
};

/** A name nothing in the folder has yet: `Title.md`, then `Title 2.md`. */
export const freeName = (files: VaultFiles, page: SavedPage) => {
  const name = nameFor(page);
  const taken = new Set(files.list().map((file) => file.path.normalize("NFC").toLowerCase()));

  for (let count = 1; ; count += 1) {
    const vaultPath = `${BOOKMARKS_FOLDER}/${name}${count === 1 ? "" : ` ${String(count)}`}.md`;

    if (!taken.has(vaultPath.toLowerCase())) {
      return vaultPath;
    }
  }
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
