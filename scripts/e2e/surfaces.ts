import { chromium } from "playwright-core";
import type { Browser, BrowserContext, Page } from "playwright-core";

import { chromiumPath } from "../env.ts";

const VIEWPORT = { height: 900, width: 1280 };

/** Where a page flow runs: the site in Chromium. */
export type PageSurfaceName = "web";

interface Surface {
  readonly page: Page;
  readonly origin: string;
  readonly close: () => Promise<void>;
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

  return {
    close: async () => {
      await context.close();
    },
    origin: baseUrl,
    page,
  } satisfies Surface;
};

/**
 * Opens flows' surfaces for one run: one Chromium shared by the web flows.
 */
export const surfaces = (baseUrl: string) => {
  let browser: Promise<Browser> | null = null;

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
