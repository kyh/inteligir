import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import type { BrowserContext } from "playwright-core";
import { z } from "zod";

const PLUGIN_DIR = path.resolve(import.meta.dirname, "../../apps/obsidian");

// WARNING: on localhost, which nothing answers: a browser gives no hashing to a page on plain HTTP elsewhere.
const VAULT_PAGE = "http://localhost:65000/";

interface SiteRequest {
  readonly body: string;
  readonly headers: Record<string, string>;
  readonly method: string;
  readonly url: string;
}

const askSite = async ({ url, ...request }: SiteRequest) => {
  const { "content-length": _length, ...headers } = request.headers;
  const response = await fetch(url, { ...request, headers });

  return {
    body: await response.text(),
    headers: Object.fromEntries(response.headers),
    status: response.status,
  };
};

/**
 * A device with this vault and the built plugin in it, in a page where a stand-in plays Obsidian.
 * Each is a browser context of its own, so it remembers nothing of another device's.
 */
export const openDevice = async (context: BrowserContext, notes: Record<string, string>) => {
  const standIn = await readFile(
    path.join(PLUGIN_DIR, "src/test-support/obsidian-app.fixture.ts"),
    "utf-8",
  );

  const page = await context.newPage();
  await page.exposeFunction("siteRequest", askSite);
  await page.route(VAULT_PAGE, async (route) => {
    await route.fulfill({ body: "<title>Vault</title>", contentType: "text/html" });
  });
  await page.goto(VAULT_PAGE);
  await page.addScriptTag({ content: stripTypeScriptTypes(standIn), type: "module" });
  await page.waitForFunction("globalThis.startObsidian !== undefined");
  await page.addScriptTag({ path: path.join(PLUGIN_DIR, "dist/main.js") });
  await page.evaluate(`globalThis.obsidianApp = startObsidian(${JSON.stringify(notes)})`);

  const ask = async (method: string, ...args: readonly string[]) =>
    z
      .string()
      .nullish()
      .parse(await page.evaluate(`obsidianApp.${method}(...${JSON.stringify(args)}) ?? null`));

  return {
    attach: async (file: string, bytes: number) => {
      await ask("attach", file, String(bytes));
    },
    hashOf: async (file: string) => (await ask("hashOf", file)) ?? null,
    openNote: async (file: string) => {
      await ask("openNote", file);
    },
    openSettings: async () => {
      await ask("openSettings");
    },
    openedNote: async () => (await ask("openedNote")) ?? null,
    openLink: async (link: string) => {
      await ask("openLink", link);
    },
    page,
    read: async (file: string) => (await ask("read", file)) ?? null,
    runCommand: async (name: string) => {
      await ask("runCommand", name);
    },
    remove: async (file: string) => {
      await ask("remove", file);
    },
    write: async (file: string, text: string) => {
      await ask("write", file, text);
    },
  };
};

export type Device = Awaited<ReturnType<typeof openDevice>>;
