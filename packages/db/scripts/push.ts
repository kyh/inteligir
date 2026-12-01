import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import config from "../drizzle.config.ts";

const dbRoot = new URL("..", import.meta.url);
const extensionsFile = fileURLToPath(new URL("sql/extensions.sql", dbRoot));
const args = process.argv.slice(2);

const applyExtensions = async () => {
  const sql = postgres(config.dbCredentials.url, {
    connection: { client_min_messages: "warning" },
    max: 1,
  });

  try {
    await sql.file(extensionsFile);
  } finally {
    await sql.end();
  }
};

if (args.includes("--explain")) {
  console.log(
    `A dry run applies nothing. The push runs sql/extensions.sql first:\n${readFileSync(extensionsFile, "utf-8")}`,
  );
} else {
  await applyExtensions();
}

const run = spawnSync("drizzle-kit", ["push", ...args], {
  cwd: dbRoot,
  stdio: "inherit",
});

process.exitCode = run.status ?? 1;
