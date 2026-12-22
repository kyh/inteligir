import { execFileSync } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";
import type { Browser, LaunchOptions, Page } from "playwright-core";
import { z } from "zod";

import { signIn } from "../app-session.ts";
import { chromiumPath, localAppUrl } from "../env.ts";
import { FLOWS } from "./flows.ts";
import type { Flow, FlowName } from "./flows.ts";
import { buildDesktop, openDesktop } from "./surfaces.ts";

const EVIDENCE_DIR = path.resolve(import.meta.dirname, "../../.evidence");

// WARNING: always this machine's app, never SMOKE_URL's: a flow makes accounts, notes and links
const BASE_URL = localAppUrl();

const VIEWPORT = { height: 900, width: 1280 };

// a dev server compiles a route on its first visit
const OPENED_WITHIN_MS = 90_000;

const USAGE = `pnpm prove --list          the feature map: every flow, its route and its files
pnpm prove <flow> [flow...]  drive those flows: the site, or the Mac app's shell
pnpm prove --all            drive every flow

Evidence lands in .evidence/<flow>/: before.png, after.png, a11y.txt, result.json.
Needs the app on this machine (pnpm dev:web, or another port in PORT) and its local Postgres. Each
run signs in as an account of its own, deleted when the run ends, passed or failed. A desktop flow
builds the shell first.`;

const isFlowName = (name: string): name is FlowName => Object.hasOwn(FLOWS, name);

const printMap = () => {
  const rows = Object.entries(FLOWS).map(([name, flow]) =>
    [
      `${name}: ${flow.summary}`,
      `  on:    ${flow.surface}`,
      `  route: ${flow.route}`,
      ...flow.files.map((file) => `  file:  ${file}`),
    ].join("\n"),
  );

  console.log(rows.join("\n\n"));
};

const accountSchema = z.object({
  email: z.string(),
  invite: z.string(),
  network: z.string(),
  newEmail: z.string(),
});

type Account = z.infer<typeof accountSchema>;

const proveAccount = (verb: "close" | "open", run: string) =>
  execFileSync("pnpm", ["--silent", "--filter", "@repo/service", "prove-account", verb, run], {
    encoding: "utf-8",
  });

const openAccount = (run: string) => accountSchema.parse(JSON.parse(proveAccount("open", run)));

const closeAccount = (run: string) => {
  try {
    proveAccount("close", run);
  } catch (error) {
    throw new Error(
      `the run's accounts are left in the database; docs/development.md says how to delete run ${run}`,
      { cause: error },
    );
  }
};

const launch = async () => {
  // Playwright exits the process on a signal, before the run's accounts are deleted
  const options: LaunchOptions = {
    handleSIGHUP: false,
    handleSIGINT: false,
    handleSIGTERM: false,
  };

  const executablePath = chromiumPath();

  if (executablePath !== undefined) {
    options.executablePath = executablePath;
  }

  try {
    return await chromium.launch(options);
  } catch (error) {
    throw new Error(
      "could not launch Chromium: run `pnpm exec playwright-core install chromium-headless-shell`, " +
        "or point PROVE_CHROMIUM at a Chromium binary",
      { cause: error },
    );
  }
};

const cookiesOf = (header: string) =>
  header.split("; ").map((pair) => {
    const at = pair.indexOf("=");

    return { name: pair.slice(0, at), url: BASE_URL, value: pair.slice(at + 1) };
  });

interface Result {
  readonly consoleErrors: readonly string[];
  readonly durationMs: number;
  readonly error: string | null;
  readonly flow: FlowName;
  readonly passed: boolean;
  readonly seen: readonly string[];
  readonly surface: Flow["surface"];
  readonly url: string | null;
}

const proveOne = async (browser: Browser, name: FlowName, account: Account, clientIp: string) => {
  const flow: Flow = FLOWS[name];
  const dir = path.join(EVIDENCE_DIR, name);
  const consoleErrors: string[] = [];
  const pages: Page[] = [];
  const startedAt = performance.now();
  const headers = { "x-forwarded-for": clientIp };

  await rm(dir, { force: true, recursive: true });
  await mkdir(dir, { recursive: true });

  const closers: (() => Promise<void>)[] = [];

  const openContext = async (surface: Flow["surface"]) => {
    if (surface === "desktop") {
      buildDesktop();

      return await openDesktop(BASE_URL, OPENED_WITHIN_MS);
    }

    const context = await browser.newContext({ viewport: VIEWPORT });

    return {
      close: async () => {
        await context.close();
      },
      page: await context.newPage(),
    };
  };

  const openPage = async (cookie: string | null, surface: Flow["surface"] = "web") => {
    const { close, page } = await openContext(surface);
    pages.push(page);
    closers.push(close);
    await page.context().setExtraHTTPHeaders(headers);

    if (cookie !== null) {
      await page.context().addCookies(cookiesOf(cookie));
    }

    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(`${message.text()} (${message.location().url})`);
      }
    });
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    return page;
  };

  const drive = async () => {
    const signedIn = async () =>
      await signIn(BASE_URL, account.email, { ...headers, origin: BASE_URL });

    const page = await openPage(flow.signsInItself ? null : await signedIn(), flow.surface);

    await page.goto(`${BASE_URL}${flow.route}`, { timeout: OPENED_WITHIN_MS });
    await page.getByRole("heading").first().waitFor({ timeout: OPENED_WITHIN_MS });
    await page.screenshot({ caret: "initial", path: path.join(dir, "before.png") });

    return await flow.run({
      baseUrl: BASE_URL,
      clientIp,
      email: account.email,
      inviteCode: account.invite,
      newEmail: account.newEmail,
      openDevice: async (who) => {
        const device = await openPage(who === "account" ? await signedIn() : null);

        if (who === "account") {
          await device.goto(`${BASE_URL}${flow.route}`);
        }

        return device;
      },
      page,
    });
  };

  const settle = async () => {
    try {
      return { error: null, seen: await drive() };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error), seen: [] };
    }
  };

  // the last browser a flow opened holds what it proved; one the run lost shows nothing
  const capture = async (last: Page | undefined) => {
    if (last === undefined || last.isClosed()) {
      return null;
    }

    try {
      await last.screenshot({
        caret: "initial",
        fullPage: true,
        path: path.join(dir, "after.png"),
      });
      await writeFile(path.join(dir, "a11y.txt"), await last.locator("body").ariaSnapshot());

      return null;
    } catch (error) {
      return `could not capture the page: ${error instanceof Error ? error.message : String(error)}`;
    }
  };

  try {
    const outcome = await settle();
    const last = pages.at(-1);
    const captureError = await capture(last);
    const error = outcome.error ?? captureError;

    const result = {
      consoleErrors,
      durationMs: Math.round(performance.now() - startedAt),
      error,
      flow: name,
      passed: error === null,
      seen: outcome.seen,
      surface: flow.surface,
      url: last?.url() ?? null,
    } satisfies Result;

    await writeFile(path.join(dir, "result.json"), `${JSON.stringify(result, null, 2)}\n`);

    return result satisfies Result;
  } finally {
    await Promise.allSettled(
      closers.map(async (close) => {
        await close();
      }),
    );
  }
};

const report = (result: Result) => {
  const mark = result.passed ? "✓" : "✗";
  console.log(
    `${mark} ${result.flow} (${String(result.durationMs)} ms) → .evidence/${result.flow}/`,
  );

  if (result.error !== null) {
    console.log(`  ${result.error}`);
  }

  if (result.consoleErrors.length > 0) {
    console.log(`  console errors: ${String(result.consoleErrors.length)} (see result.json)`);
  }
};

const prove = async (names: readonly FlowName[]) => {
  const run = Date.now().toString(36);
  const browser = await launch();
  const results: Result[] = [];

  const stop = () => {
    void browser.close();
  };

  process.once("SIGHUP", stop);
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  let accountsLeft = true;

  const closeAccounts = () => {
    if (accountsLeft) {
      accountsLeft = false;
      closeAccount(run);
    }
  };

  // Playwright's Electron driver exits the process on a signal, past the `finally` below
  process.once("exit", closeAccounts);

  try {
    const account = openAccount(run);

    for (const [index, name] of names.entries()) {
      if (!browser.isConnected()) {
        break;
      }

      // sign-ins are counted per address, so each flow comes from its own
      const result = await proveOne(
        browser,
        name,
        account,
        `${account.network}${String(index + 1)}`,
      );

      report(result);
      results.push(result);
    }
  } finally {
    try {
      await browser.close();
    } finally {
      closeAccounts();
    }
  }

  return results.length === names.length && results.every(({ passed }) => passed);
};

const main = async () => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { all: { type: "boolean" }, help: { type: "boolean" }, list: { type: "boolean" } },
  });

  if (values.list === true) {
    printMap();

    return 0;
  }

  const names = values.all === true ? Object.keys(FLOWS) : positionals;
  const unknown = names.filter((name) => !isFlowName(name));

  if (values.help === true || names.length === 0 || unknown.length > 0) {
    const problem = unknown.length > 0 ? `unknown flow: ${unknown.join(", ")}\n\n` : "";
    console.error(`${problem}${USAGE}`);

    return values.help === true ? 0 : 2;
  }

  return (await prove(names.filter(isFlowName))) ? 0 : 1;
};

process.exitCode = await main();
