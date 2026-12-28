import type { SaveLinkInput, SavePageInput } from "@repo/contract/vault/vault-schema";

import { vaultEngine } from "../vault/vault.ts";
import { fetchPage } from "./page-fetch.ts";
import { webPage } from "./web-page.ts";

/** Reads a page and saves it as a note, whichever way it was asked for. */
export const saveWebPage = async (asked: SavePageInput) =>
  await vaultEngine.savePage(await webPage(fetchPage, asked));

/** Saves a page the site has to read itself. */
export const saveLink = async ({ tags, url }: SaveLinkInput) =>
  await saveWebPage({ article: "", tags, title: "", url });
