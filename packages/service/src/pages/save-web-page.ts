import type { SaveLinkInput, SavePageInput } from "@repo/contract/vault/vault-schema";

import { keepPage } from "../vault/notes.ts";
import { fetchPage } from "./page-fetch.ts";
import { webPage } from "./web-page.ts";

/** Reads a page and saves it as a note, whichever way it was asked for. */
export const saveWebPage = async (userId: string, asked: SavePageInput) =>
  await keepPage(userId, await webPage(fetchPage, asked));

/** Saves a page the site has to read itself. */
export const saveLink = async (userId: string, { tags, url }: SaveLinkInput) =>
  await saveWebPage(userId, { article: "", tags, title: "", url });
