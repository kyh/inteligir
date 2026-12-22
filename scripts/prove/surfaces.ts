import { execFileSync } from "node:child_process";
import { chown, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { _electron, chromium } from "playwright-core";
import type { Browser, BrowserContext, Page } from "playwright-core";
import { z } from "zod";

import { chromiumPath } from "../env.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const DESKTOP_DIR = path.join(ROOT, "apps/desktop");

const DESKTOP_DEV_ORIGIN = "http://localhost:5174";

const COLD_COMPILE_MS = 90_000;

const VIEWPORT = { height: 900, width: 1280 };

/** Where a flow runs: the site in Chromium, or the Mac app's shell in Electron. */
export type SurfaceName = "web" | "desktop";

interface Surface {
  readonly page: Page;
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
        "or point PROVE_CHROMIUM at a Chromium binary.",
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
  context.setDefaultNavigationTimeout(COLD_COMPILE_MS);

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
    page,
  } satisfies Surface;
};

const electronBinary = () =>
  z.string().parse(createRequire(path.join(DESKTOP_DIR, "package.json"))("electron"));

const NOBODY = 65_534;

const unprivilegedElectron = async (binary: string) => {
  const home = await mkdtemp(path.join(tmpdir(), "prove-desktop-"));
  const executablePath = path.join(home, "electron");

  await chown(home, NOBODY, NOBODY);
  await writeFile(
    executablePath,
    [
      "#!/bin/sh",
      'for arg do shift; [ "$arg" = --no-sandbox ] || set -- "$@" "$arg"; done',
      "unset XDG_CONFIG_HOME XDG_CACHE_HOME XDG_DATA_HOME XDG_STATE_HOME XDG_RUNTIME_DIR",
      `HOME='${home}' exec setpriv --reuid=${NOBODY} --regid=${NOBODY} --clear-groups -- '${binary}' "$@"`,
      "",
    ].join("\n"),
    { mode: 0o755 },
  );

  return { executablePath, home };
};

const forget = async (home: string | null) => {
  if (home !== null) {
    await rm(home, { force: true, recursive: true });
  }
};

const electronLauncher = async () => {
  const binary = electronBinary();

  if (process.getuid?.() === 0) {
    return await unprivilegedElectron(binary);
  }

  return { executablePath: binary, home: null };
};

const openDesktop = async ({ baseUrl, clientIp, cookies, route }: OpenOptions) => {
  if (new URL(baseUrl).origin !== DESKTOP_DEV_ORIGIN) {
    throw new Error(
      `the Mac app's shell loads ${DESKTOP_DEV_ORIGIN} in development, not ${baseUrl}`,
    );
  }

  const launcher = await electronLauncher();

  const launch = async () => {
    try {
      return await _electron.launch({
        args: ["--ozone-platform=headless", "--ozone-override-screen-size=1280,900", DESKTOP_DIR],
        executablePath: launcher.executablePath,
      });
    } catch (error) {
      await forget(launcher.home);

      const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);

      const asNobody =
        launcher.home === null
          ? ""
          : ` (as root, prove runs Electron as nobody through setpriv, so setpriv must be installed and uid ${NOBODY} must be able to read ${ROOT})`;

      throw new Error(`could not launch the desktop shell${asNobody}: ${reason}`, { cause: error });
    }
  };

  const app = await launch();

  const close = async () => {
    await app.close();
    await forget(launcher.home);
  };

  try {
    const page = await app.firstWindow({ timeout: COLD_COMPILE_MS });

    await page.waitForLoadState("load", { timeout: COLD_COMPILE_MS });
    await app.context().setExtraHTTPHeaders(headersFor(clientIp));
    await prepare(app.context(), cookies);

    if (new URL(page.url()).pathname !== route) {
      await visit(page, `${baseUrl}${route}`);
    }

    return { close, page } satisfies Surface;
  } catch (error) {
    await close();

    throw error;
  }
};

/**
 * Opens flows' surfaces for one run: one Chromium shared by the web flows, and each app built
 * once before its first flow.
 */
export const surfaces = (baseUrl: string) => {
  let browser: Promise<Browser> | null = null;
  const builds = new Map<string, true>();

  const buildOnce = (filter: string) => {
    if (!builds.has(filter)) {
      build(filter);
      builds.set(filter, true);
    }
  };

  const sharedBrowser = async () => {
    browser ??= launchChromium(
      async (executablePath) =>
        await chromium.launch(executablePath === undefined ? {} : { executablePath }),
    );

    return await browser;
  };

  const open = async (
    surface: SurfaceName,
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

      case "desktop": {
        buildOnce("@repo/desktop");

        return await openDesktop(options);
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
