import { execFileSync } from "node:child_process";
import { chmod, chown, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { _electron } from "playwright-core";
import { z } from "zod";

const ROOT = path.resolve(import.meta.dirname, "../..");
const DESKTOP_DIR = path.join(ROOT, "apps/desktop");

const DESKTOP_DEV_ORIGIN = "http://localhost:5174";

/** Where a flow runs: the site in Chromium, or the Mac app's shell in Electron. */
export type SurfaceName = "desktop" | "web";

/** Builds the Mac app's shell, which `openDesktop` opens. */
export const buildDesktop = () => {
  try {
    execFileSync("pnpm", ["--silent", "-F", "@repo/desktop", "build"], { stdio: "pipe" });
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);

    throw new Error(`pnpm -F @repo/desktop build failed: ${reason}`, { cause: error });
  }
};

const NOBODY = 65_534;

const unprivileged = async (binary: string, dir: string, home: string) => {
  const executablePath = path.join(dir, "electron");

  // WARNING: root runs this script, so nobody owns only `home`, never the folder the script is in.
  await chmod(dir, 0o755);
  await chown(home, NOBODY, NOBODY);
  await writeFile(
    executablePath,
    [
      "#!/bin/sh",
      // Playwright adds --no-sandbox as root; as nobody the sandbox works, so it stays on
      'for arg do shift; [ "$arg" = --no-sandbox ] || set -- "$@" "$arg"; done',
      "unset XDG_CONFIG_HOME XDG_CACHE_HOME XDG_DATA_HOME XDG_STATE_HOME XDG_RUNTIME_DIR",
      `HOME='${home}' exec setpriv --reuid=${NOBODY} --regid=${NOBODY} --clear-groups -- '${binary}' "$@"`,
      "",
    ].join("\n"),
    { mode: 0o755 },
  );

  return executablePath;
};

/** Opens the built shell's window on the local app, with a profile deleted when it closes. */
export const openDesktop = async (baseUrl: string, timeout: number) => {
  if (new URL(baseUrl).origin !== DESKTOP_DEV_ORIGIN) {
    throw new Error(
      `the Mac app's shell loads ${DESKTOP_DEV_ORIGIN} in development, not ${baseUrl}`,
    );
  }

  const binary = z
    .string()
    .parse(createRequire(path.join(DESKTOP_DIR, "package.json"))("electron"));

  const dir = await mkdtemp(path.join(tmpdir(), "prove-desktop-"));
  const home = path.join(dir, "home");

  await mkdir(home);

  const forget = async () => {
    await rm(dir, { force: true, recursive: true });
  };

  const launch = async () => {
    const root = process.getuid?.() === 0;

    try {
      return await _electron.launch({
        args: [
          `--user-data-dir=${path.join(home, "profile")}`,
          ...(process.platform === "linux"
            ? ["--ozone-platform=headless", "--ozone-override-screen-size=1280,900"]
            : []),
          DESKTOP_DIR,
        ],
        executablePath: root ? await unprivileged(binary, dir, home) : binary,
      });
    } catch (error) {
      await forget();

      const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);

      const asNobody = root
        ? ` (as root, prove runs Electron as nobody through setpriv, so setpriv must be installed and uid ${String(NOBODY)} must be able to read ${ROOT})`
        : "";

      throw new Error(`could not launch the desktop shell${asNobody}: ${reason}`, {
        cause: error,
      });
    }
  };

  const app = await launch();

  const close = async () => {
    await app.close();
    await forget();
  };

  try {
    const page = await app.firstWindow({ timeout });
    await page.waitForLoadState("load", { timeout });

    return { close, page };
  } catch (error) {
    await close();
    throw error;
  }
};
