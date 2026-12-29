import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { signIn } from "../app-session.ts";
import { appUrl, databaseUrl } from "../env.ts";
import { FLOWS } from "./flows.ts";
import type { Flow, FlowName } from "./flows.ts";
import { surfaces } from "./surfaces.ts";

const EVIDENCE_DIR = path.resolve(import.meta.dirname, "../../.evidence");

const BASE_URL = appUrl().replace(/\/$/u, "");

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost"]);

const USAGE = `pnpm e2e --list          the feature map: every flow, its route and its files
pnpm e2e <flow> [flow...]  drive those flows, each on the surface --list names
pnpm e2e --all            drive every flow of a site with one owner

Evidence lands in .evidence/<flow>/: before.png, after.png, a11y.txt, result.json.
Needs the dev server (pnpm dev:web). The accounts flow needs it started as a site with accounts:
OWNER_PASSWORD= ACCOUNTS_EMAIL_FROM=Inteligir RESEND_API_KEY=any pnpm dev:web`;

const isFlowName = (name: string): name is FlowName => Object.hasOwn(FLOWS, name);

const OWNER_FLOWS = Object.entries(FLOWS).flatMap(([name, { site }]) =>
  site === "owner" ? [name] : [],
);

const printMap = () => {
  const rows = Object.entries(FLOWS).map(([name, flow]) =>
    [
      `${name} — ${flow.summary}`,
      `  on:    ${flow.surface}`,
      `  route: ${flow.route}`,
      ...flow.files.map((file) => `  file:  ${file}`),
    ].join("\n"),
  );

  process.stdout.write(`${rows.join("\n\n")}\n`);
};

const cookiesFor = (cookie: string) => {
  const { hostname } = new URL(BASE_URL);

  return cookie.split("; ").map((pair) => {
    const [name = "", ...rest] = pair.split("=");

    return { domain: hostname, name, path: "/", value: rest.join("=") };
  });
};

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

type Surfaces = ReturnType<typeof surfaces>;

const rateLimitAddressOfFlow = (index: number) => `198.51.100.${(index % 254) + 1}`;

interface Stage {
  readonly close: () => Promise<void>;
  readonly outline: () => Promise<string>;
  readonly readErrors: () => Promise<readonly string[]>;
  readonly run: () => Promise<readonly string[]>;
  readonly screenshot: (file: string, whole: boolean) => Promise<void>;
  readonly url: () => string | null;
}

const stageOf = async (opened: Surfaces, flow: Flow, cookie: string, clientIp: string) => {
  const { close, newDevice, origin, page } = await opened.open(
    flow.surface,
    flow.route.replace(/\?.*$/u, ""),
    flow.signsInItself ? null : cookiesFor(cookie),
    clientIp,
  );

  const errors: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));

  return {
    close,
    outline: async () => await page.locator("body").ariaSnapshot(),
    readErrors: async () => await Promise.resolve(errors),
    run: async () =>
      await flow.run({
        baseUrl: BASE_URL,
        newDevice,
        origin,
        page,
        stamp: Date.now().toString(36),
      }),
    screenshot: async (file, whole) => {
      await page.screenshot({ caret: "initial", fullPage: whole, path: file });
    },
    url: () => page.url(),
  } satisfies Stage;
};

const attempt = async <T>(step: () => Promise<T>, otherwise: T) => {
  try {
    return { error: null, value: await step() };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), value: otherwise };
  }
};

const runOne = async (
  opened: Surfaces,
  name: FlowName,
  flow: Flow,
  cookie: string,
  clientIp: string,
) => {
  const dir = path.join(EVIDENCE_DIR, name);
  const startedAt = performance.now();

  await rm(dir, { force: true, recursive: true });
  await mkdir(dir, { recursive: true });

  const record = async (outcome: Pick<Result, "consoleErrors" | "error" | "seen" | "url">) => {
    const result = {
      ...outcome,
      durationMs: Math.round(performance.now() - startedAt),
      flow: name,
      passed: outcome.error === null,
      surface: flow.surface,
    } satisfies Result;

    await writeFile(path.join(dir, "result.json"), `${JSON.stringify(result, null, 2)}\n`);

    return result;
  };

  const { error: openError, value: stage } = await attempt<Stage | null>(
    async () => await stageOf(opened, flow, cookie, clientIp),
    null,
  );

  if (stage === null) {
    return await record({
      consoleErrors: [],
      error: `could not open the ${flow.surface} surface: ${openError}`,
      seen: [],
      url: null,
    });
  }

  const ran = await attempt<readonly string[]>(async () => {
    await stage.screenshot(path.join(dir, "before.png"), false);

    return await stage.run();
  }, []);

  const url = stage.url();
  const logged = await attempt<readonly string[]>(stage.readErrors, []);

  const kept = await attempt(async () => {
    await stage.screenshot(path.join(dir, "after.png"), true);
    await writeFile(path.join(dir, "a11y.txt"), await stage.outline());
  }, undefined);

  const closed = await attempt(stage.close, undefined);
  const lost = kept.error ?? logged.error ?? closed.error;

  return await record({
    consoleErrors: logged.value,
    error: ran.error ?? (lost === null ? null : `the flow ran, but its evidence is short: ${lost}`),
    seen: ran.value,
    url,
  });
};

const runAll = async (
  opened: Surfaces,
  names: readonly FlowName[],
  cookie: string,
  done: readonly Result[] = [],
) => {
  const [name, ...rest] = names;

  if (name === undefined) {
    return done;
  }

  const result = await runOne(
    opened,
    name,
    FLOWS[name],
    cookie,
    rateLimitAddressOfFlow(done.length),
  );

  const mark = result.passed ? "✓" : "✗";

  process.stdout.write(`${mark} ${name} (${result.durationMs} ms) → .evidence/${name}/\n`);

  if (!result.passed) {
    process.stdout.write(`  ${String(result.error)}\n`);
  }

  if (result.consoleErrors.length > 0) {
    process.stdout.write(`  console errors: ${result.consoleErrors.length} (see result.json)\n`);
  }

  return await runAll(opened, rest, cookie, [...done, result]);
};

const refusalOfTarget = () => {
  if (!LOCAL_HOSTS.has(new URL(BASE_URL).hostname)) {
    return `${BASE_URL} is not this machine: flows write to the app they drive, so e2e drives only a local one`;
  }

  const databaseHost = URL.parse(databaseUrl() ?? "")?.hostname ?? "";

  if (!LOCAL_HOSTS.has(databaseHost)) {
    return "POSTGRES_URL is not this machine's: flows write to the database, so e2e uses only a local one";
  }

  return null;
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

  const names = values.all === true ? OWNER_FLOWS : positionals;
  const unknown = names.filter((name) => !isFlowName(name));

  if (values.help === true || names.length === 0 || unknown.length > 0) {
    const problem = unknown.length > 0 ? `unknown flow: ${unknown.join(", ")}\n\n` : "";

    process.stderr.write(`${problem}${USAGE}\n`);

    return values.help === true ? 0 : 2;
  }

  const refusal = refusalOfTarget();

  if (refusal !== null) {
    process.stderr.write(`${refusal}\n`);

    return 2;
  }

  const flows = names.filter(isFlowName);
  const cookie = flows.every((name) => FLOWS[name].signsInItself) ? "" : await signIn(BASE_URL);
  const opened = surfaces(BASE_URL);

  try {
    const results = await runAll(opened, flows, cookie);

    return results.every((result) => result.passed) ? 0 : 1;
  } finally {
    await opened.close();
  }
};

process.exitCode = await main();
