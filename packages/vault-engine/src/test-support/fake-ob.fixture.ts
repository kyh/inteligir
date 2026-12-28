// Stands where Obsidian's `ob` command does: the same arguments, the same files in the same places
// and the same words printed, with nothing sent anywhere. Read off obsidian-headless 0.0.14.
// What it does on `sync` is a list of steps the suite leaves in `steps.json`, or being level at once.

import fs from "node:fs";
import path from "node:path";
import { text } from "node:stream/consumers";
import { setTimeout as wait } from "node:timers/promises";
import { parseArgs } from "node:util";

import { z } from "zod";

const home = path.join(process.cwd(), "obsidian-headless");
const syncHome = path.join(home, "sync/vault-1");
const configFile = path.join(syncHome, "config.json");

const stepsSchema = z.array(
  z.union([
    z.object({ print: z.string() }),
    z.object({ complain: z.string() }),
    z.object({ waitMs: z.number() }),
    z.object({ exit: z.number() }),
    z.object({ list: z.string() }),
    z.object({ remove: z.string() }),
    z.object({ write: z.string(), text: z.string() }),
  ]),
);

const configSchema = z.record(z.string(), z.string());

const { positionals, values } = parseArgs({
  allowPositionals: true,
  args: process.argv.slice(2),
  options: {
    "conflict-strategy": { type: "string" },
    "device-name": { type: "string" },
    "file-types": { type: "string" },
    continuous: { type: "boolean" },
    email: { type: "string" },
    json: { type: "boolean" },
    mfa: { type: "string" },
    mode: { type: "string" },
    path: { type: "string" },
    vault: { type: "string" },
  },
});

const readConfig = () => configSchema.parse(JSON.parse(fs.readFileSync(configFile, "utf-8")));

const login = async () => {
  const password = await text(process.stdin);

  if (password !== "right password") {
    console.error(
      "Login failed: Error: Login failed, please double check your email and password.",
    );
    console.error("    at async Command.<anonymous> (cli.js:1:1)");
    process.exitCode = 2;
  } else if (values.email === "two-factor@example.com" && values.mfa === undefined) {
    // The command asks for the code on an input that already ended, and so just ends.
    process.exitCode = 13;
  } else {
    fs.mkdirSync(home, { recursive: true });
    fs.writeFileSync(path.join(home, "auth_token"), "token");
    console.log(`Logged in as Someone (${values.email ?? ""})`);
  }
};

const setUp = async () => {
  if ((await text(process.stdin)) === "wrong") {
    console.error("Failed to validate password. Error: Wrong encryption password.");
    process.exitCode = 2;

    return;
  }

  fs.mkdirSync(syncHome, { recursive: true });

  fs.writeFileSync(
    configFile,
    JSON.stringify({ vaultId: values.vault, vaultName: "Notes", vaultPath: values.path }),
  );
};

const configure = () => {
  const { syncMode: _was, ...config } = readConfig();
  const mode = values.mode === "bidirectional" ? {} : { syncMode: values.mode };
  fs.writeFileSync(configFile, JSON.stringify({ ...config, ...mode }));
};

const sync = async () => {
  const root = values.path ?? "";
  const starts = path.join(process.cwd(), "starts.log");
  fs.appendFileSync(starts, "start\n");

  const steps = fs.existsSync("steps.json")
    ? stepsSchema.parse(JSON.parse(fs.readFileSync("steps.json", "utf-8")))
    : [{ print: "Fully synced" }];

  for (const step of steps) {
    if ("print" in step) {
      console.log(step.print);
    } else if ("complain" in step) {
      console.error(step.complain);
    } else if ("waitMs" in step) {
      await wait(step.waitMs);
    } else if ("exit" in step) {
      process.exit(step.exit);
    } else if ("list" in step) {
      const files = fs.readdirSync(root, { recursive: true });
      const remembers = fs.existsSync(path.join(syncHome, "state.db"));
      fs.writeFileSync(step.list, JSON.stringify({ files, remembers }));
    } else if ("remove" in step) {
      fs.rmSync(path.join(root, step.remove));
    } else {
      fs.mkdirSync(path.dirname(path.join(root, step.write)), { recursive: true });
      fs.writeFileSync(path.join(root, step.write), step.text);
    }
  }

  // Up until it is stopped, as `--continuous` is.
  setInterval(() => {
    process.uptime();
  }, 60_000);
};

switch (positionals[0]) {
  case "login": {
    await login();
    break;
  }

  case "sync-list-remote": {
    console.log(JSON.stringify({ shared: [], vaults: [{ id: "vault-1", name: "Notes" }] }));
    break;
  }

  case "sync-setup": {
    await setUp();
    break;
  }

  case "sync-config": {
    configure();
    break;
  }

  default: {
    await sync();
  }
}
