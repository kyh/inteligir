import { spawn } from "node:child_process";
import process from "node:process";
import { setTimeout } from "node:timers/promises";

import { createConsola } from "consola";

import { run } from "./commands.ts";
import { commandEnv } from "./env.ts";
import { userAgentOf } from "./product.ts";

const OPENERS: Readonly<Partial<Record<NodeJS.Platform, readonly string[]>>> = {
  darwin: ["open"],
  linux: ["xdg-open"],
  win32: ["cmd", "/c", "start", '""'],
};

const openInBrowser = (url: URL) => {
  const opener = OPENERS[process.platform];

  if (opener === undefined) {
    return;
  }

  const [command = "", ...args] = opener;
  const child = spawn(command, [...args, url.href], { detached: true, stdio: "ignore" });
  child.once("error", () => {
    child.unref();
  });
  child.unref();
};

process.exitCode = await run(
  {
    env: commandEnv(),
    fetch: globalThis.fetch,
    now: Date.now,
    open: openInBrowser,
    out: (text) => {
      process.stdout.write(`${text}\n`);
    },
    say: createConsola({ stderr: process.stderr, stdout: process.stderr }),
    userAgent: userAgentOf(process.platform),
    wait: async (ms) => {
      await setTimeout(ms);
    },
  },
  process.argv.slice(2),
);
