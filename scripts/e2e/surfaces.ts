import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import type { Browser, BrowserContext, Page } from "playwright-core";

import { z } from "zod";

import { chromiumPath } from "../env.ts";
import { openDevice } from "./obsidian-device.ts";
import type { Device } from "./obsidian-device.ts";

const EXTENSION_DIR = path.resolve(import.meta.dirname, "../../apps/extension/.output/chrome-mv3");

const VIEWPORT = { height: 900, width: 1280 };

/** Where a page flow runs: the site in Chromium, or the extension in Chromium. */
export type PageSurfaceName = "extension" | "web";

interface Surface {
  readonly page: Page;
  readonly origin: string;
  readonly close: () => Promise<void>;
  readonly newDevice: (notes: Record<string, string>) => Promise<Device>;
}

interface Cookie {
  readonly domain: string;
  readonly name: string;
  readonly path: string;
  readonly value: string;
}

interface OpenOptions {
  readonly baseUrl: string;
  readonly clientIp: string;
  readonly cookies: readonly Cookie[] | null;
  readonly route: string;
}

const launchChromium = async <T>(launcher: (executablePath: string | undefined) => Promise<T>) => {
  try {
    return await launcher(chromiumPath());
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);

    throw new Error(
      `could not launch Chromium (${reason}). ` +
        "Run `pnpm exec playwright-core install chromium-headless-shell`, " +
        "or point E2E_CHROMIUM at a Chromium binary.",
      { cause: error },
    );
  }
};

const build = (filter: string) => {
  try {
    execFileSync("pnpm", ["--silent", "-F", filter, "build"], { encoding: "utf-8", stdio: "pipe" });
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);

    throw new Error(`pnpm -F ${filter} build failed: ${reason}`, { cause: error });
  }
};

const visit = async (page: Page, url: string) => {
  await page.goto(url);
};

const prepare = async (context: BrowserContext, cookies: readonly Cookie[] | null) => {
  if (cookies !== null) {
    await context.addCookies([...cookies]);
  }
};

const headersFor = (clientIp: string) => ({ "x-forwarded-for": clientIp });

const openWeb = async (browser: Browser, { baseUrl, clientIp, cookies, route }: OpenOptions) => {
  const context = await browser.newContext({
    extraHTTPHeaders: headersFor(clientIp),
    viewport: VIEWPORT,
  });

  await prepare(context, cookies);

  const page = await context.newPage();

  await visit(page, `${baseUrl}${route}`);

  const devices: BrowserContext[] = [];

  return {
    close: async () => {
      await Promise.all(
        [context, ...devices].map(async (opened) => {
          await opened.close();
        }),
      );
    },
    newDevice: async (notes) => {
      if (devices.length === 0) {
        build("@repo/obsidian");
      }

      const device = await browser.newContext();
      devices.push(device);

      return await openDevice(device, notes);
    },
    origin: baseUrl,
    page,
  } satisfies Surface;
};

// WARNING: allowed to reach this machine beforehand, since a flow can't answer the browser's prompt.
const allowedExtension = async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "e2e-extension-"));
  const manifest = path.join(dir, "manifest.json");

  await cp(EXTENSION_DIR, dir, { recursive: true });

  const built = z.looseObject({}).parse(JSON.parse(await readFile(manifest, "utf-8")));

  await writeFile(
    manifest,
    JSON.stringify({ ...built, host_permissions: ["http://localhost/*", "http://127.0.0.1/*"] }),
  );

  return dir;
};

const noDevice = async () => await Promise.reject(new Error("Only the web surface opens devices"));

const openExtension = async ({ clientIp, cookies, route }: OpenOptions) => {
  const dir = await allowedExtension();

  const context = await launchChromium(
    async (executablePath) =>
      await chromium.launchPersistentContext("", {
        args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
        executablePath,
        extraHTTPHeaders: headersFor(clientIp),
        viewport: VIEWPORT,
      }),
  );

  const close = async () => {
    await context.close();
    await rm(dir, { force: true, recursive: true });
  };

  try {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
    const origin = `chrome-extension://${new URL(worker.url()).host}`;

    await prepare(context, cookies);

    const page = await context.newPage();

    await visit(page, `${origin}${route}`);

    return { close, newDevice: noDevice, origin, page } satisfies Surface;
  } catch (error) {
    await close();

    throw error;
  }
};

/**
 * Opens flows' surfaces for one run: one Chromium shared by the web flows, and the extension
 * built once before its first flow.
 */
export const surfaces = (baseUrl: string) => {
  let browser: Promise<Browser> | null = null;
  let extensionBuilt = false;

  const sharedBrowser = async () => {
    browser ??= launchChromium(
      async (executablePath) =>
        await chromium.launch(executablePath === undefined ? {} : { executablePath }),
    );

    return await browser;
  };

  const open = async (
    surface: PageSurfaceName,
    route: string,
    cookies: readonly Cookie[] | null,
    clientIp: string,
  ) => {
    const options = { baseUrl, clientIp, cookies, route };

    switch (surface) {
      case "web": {
        const shared = await sharedBrowser();

        return await openWeb(shared, options);
      }

      case "extension": {
        if (!extensionBuilt) {
          build("@repo/extension");
          extensionBuilt = true;
        }

        return await openExtension(options);
      }

      default: {
        return surface satisfies never;
      }
    }
  };

  const close = async () => {
    if (browser !== null) {
      const shared = await browser;

      await shared.close();
    }
  };

  return { close, open };
};
