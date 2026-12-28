import type { SavePageAsk } from "@repo/contract/rpc/vault-contract";

import { fetchPage } from "../pages/page-fetch.ts";
import { webPage } from "../pages/web-page.ts";
import { vaultEngine } from "./vault.ts";

/** Reads a page and saves it as a note, whichever way it was asked for. */
export const savePage = async (ask: SavePageAsk) =>
  await vaultEngine.savePage(await webPage(fetchPage, ask));

/** Saves a page the site has to read itself. */
export const saveLink = async ({ tags, url }: Pick<SavePageAsk, "tags" | "url">) =>
  await savePage({ article: "", tags, title: "", url });
