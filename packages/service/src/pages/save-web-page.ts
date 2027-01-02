import type { SaveLinkInput, SavePageInput } from "@repo/contract/vault/vault-schema";

import { recordEvent } from "../events/event-log.ts";
import { keepPage } from "../vault/notes.ts";
import { fetchPage } from "./page-fetch.ts";
import { webPage } from "./web-page.ts";

/** Reads a page and saves it as a note, whichever way it was asked for. */
export const saveWebPage = async (userId: string, asked: SavePageInput) => {
  const page = await webPage(fetchPage, asked);
  const kept = await keepPage(userId, page);

  if (kept.created) {
    const title = page.title === "" ? page.url : page.title;
    await recordEvent(userId, { path: kept.path, source: "page", title, url: page.url });
  }

  return kept;
};

/** Saves a page the site has to read itself. */
export const saveLink = async (userId: string, { tags, url }: SaveLinkInput) =>
  await saveWebPage(userId, { article: "", tags, title: "", url });
