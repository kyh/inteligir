import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const USAGE = `pnpm bootstrap --yes  Set up this checkout: .env, local database and its tables`;

const { help } = parseArgs({
  options: { help: { type: "boolean" }, yes: { type: "boolean" } },
}).values;

const ROOT_DIR = path.resolve(import.meta.dirname, "..");

const SLOW_DOWNLOAD_MS = 4.5 * 60 * 1000;

const CYAN = "\u001B[36m";
const DIM = "\u001B[2m";
const RESET = "\u001B[0m";
const GREEN = "\u001B[32m";

const at = (file: string) => path.join(ROOT_DIR, file);

const run = (command: string) => {
  execSync(command, { cwd: ROOT_DIR, stdio: "inherit" });
};

const createEnv = () => {
  if (existsSync(at(".env"))) {
    console.log("  ✓ .env already exists, skipping");

    return;
  }

  const password = `OWNER_PASSWORD="${randomBytes(12).toString("base64url")}"`;

  const env = readFileSync(at(".env.example"), "utf-8").replace(/^OWNER_PASSWORD=.*$/mu, password);

  writeFileSync(at(".env"), env);
  console.log("  ✓ .env created from .env.example, with a fresh OWNER_PASSWORD");
};

const startOrDownload = () => {
  const startedAt = Date.now();

  try {
    run("pnpm db:start");
  } catch (error) {
    if (Date.now() - startedAt < SLOW_DOWNLOAD_MS) {
      throw error;
    }

    console.log(
      "\n  The download of Postgres was too slow for the 5 minutes that a start waits.\n" +
        "  Downloading without a limit, then starting again. This one fetches every Supabase\n" +
        "  service (about 400 MB), and keeps each it finishes if you stop and run this again.\n",
    );
    run("pnpm -F db download");
    run("pnpm db:start");
  }
};

const startPostgres = () => {
  console.log("\nStarting local Supabase (the first time, this downloads Postgres)...");

  try {
    startOrDownload();
  } catch (error) {
    console.log(
      `\n  ${DIM}✗ Local Supabase didn't start.${RESET} The CLI's message above says why. Its native ` +
        "runtime needs macOS 14+ on Apple silicon or Linux (glibc 2.35+).",
    );
    throw error;
  }

  console.log("  ✓ Postgres ready");
};

const migrate = () => {
  console.log("\nMaking the database's tables...");

  try {
    run("pnpm db:migrate");
  } catch (error) {
    console.log(
      `\n  ${DIM}✗ A migration failed.${RESET} If this branch's database was made by another ` +
        "version of the schema, run 'pnpm db:reset' to rebuild it, then re-run 'pnpm bootstrap --yes'.",
    );
    throw error;
  }

  console.log("  ✓ Migrated the dev and test databases");
};

const checkAgentTooling = () => {
  console.log("\nAgent tooling...");

  console.log(
    `  ${DIM}○ Workflow skills and a browser agent install at user level${RESET} ` +
      "(recommendations: .agents/skills/practices-development/SKILL.md)",
  );
};

const provision = () => {
  console.log("\nConfiguring environment...");
  createEnv();
  startPostgres();
  migrate();
  checkAgentTooling();

  console.log(`\n  ${GREEN}Setup complete!${RESET}\n`);
  console.log(`  Start:  ${CYAN}pnpm dev${RESET}       (web → http://localhost:3000)`);
  console.log(
    `  Verify: ${CYAN}pnpm verify${RESET}    (the static CI gate; AGENTS.md lists the rest)`,
  );
  console.log(`  Login:  the OWNER_PASSWORD in ${CYAN}.env${RESET}`);
  console.log(
    `  Obsidian: any email with ${CYAN}right password${RESET}  (a stand-in; see VAULT_CLIENT in .env)`,
  );
  console.log(`  Agents: read ${CYAN}AGENTS.md${RESET}\n`);
};

if (help === true) {
  console.log(USAGE);
} else {
  provision();
}
