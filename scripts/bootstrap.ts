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

const pushSchema = () => {
  console.log("\nMaking the database's tables...");

  try {
    run("pnpm db:push");
  } catch (error) {
    console.log(
      `\n  ${DIM}✗ The push stopped.${RESET} If another version of the schema made this ` +
        "database, run 'pnpm db:reset' to rebuild it, then re-run 'pnpm bootstrap --yes'.",
    );
    throw error;
  }

  console.log("  ✓ Pushed the schema to packages/db/local.db");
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
  pushSchema();
  checkAgentTooling();

  console.log(`\n  ${GREEN}Setup complete!${RESET}\n`);
  console.log(`  Start:  ${CYAN}pnpm dev${RESET}       (web → http://localhost:3000)`);
  console.log(
    `  Verify: ${CYAN}pnpm verify${RESET}    (the static CI gate; AGENTS.md lists the rest)`,
  );
  console.log(`  Login:  the OWNER_PASSWORD in ${CYAN}.env${RESET}`);
  console.log(`  Agents: read ${CYAN}AGENTS.md${RESET}\n`);
};

if (help === true) {
  console.log(USAGE);
} else {
  provision();
}
