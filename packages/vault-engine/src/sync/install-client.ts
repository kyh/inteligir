import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

import lock from "../../client/package-lock.json" with { type: "json" };
import manifest from "../../client/package.json" with { type: "json" };

const INSTALL_MAX_MS = 180_000;

// oxlint-disable-next-line typescript/strict-void-return -- execFile answers the child it started, which promisify drops
const execute = promisify(execFile);

/**
 * Puts Obsidian's client on the disk from npm, at the versions and hashes the lockfile names, and
 * answers its command. Its licence lets nobody pass it on, so it is in no bundle or image of ours.
 */
export const installClient = async ({
  commandPath,
  dataDir,
}: {
  commandPath: string;
  dataDir: string;
}) => {
  const files = { "package-lock.json": lock, "package.json": manifest };
  const version = createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 12);
  const clients = path.join(dataDir, "client");
  const installed = path.join(clients, version);

  if (!fs.existsSync(installed)) {
    // Drafts of an install that was cut short, and versions no longer used.
    fs.rmSync(clients, { force: true, recursive: true });
    const draft = `${installed}.draft`;
    fs.mkdirSync(draft, { recursive: true });

    for (const [name, content] of Object.entries(files)) {
      fs.writeFileSync(path.join(draft, name), JSON.stringify(content));
    }

    await execute("npm", ["ci", "--no-audit", "--no-fund"], {
      cwd: draft,
      env: { HOME: draft, PATH: commandPath },
      timeout: INSTALL_MAX_MS,
    });

    fs.renameSync(draft, installed);
  }

  return path.join(installed, "node_modules/obsidian-headless/cli.js");
};
