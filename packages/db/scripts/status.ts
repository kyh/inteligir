import postgres from "postgres";

import { postgresUrl } from "../src/env.ts";

const report = async (url: string) => {
  const { host, pathname } = new URL(url);
  const sql = postgres(url, { connect_timeout: 2, max: 1 });

  try {
    const [row] = await sql<{ server_version: string }[]>`show server_version`;
    console.log(`Postgres ${row?.server_version ?? ""} answers at ${host}${pathname}`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(
      `Nothing answers at ${host}${pathname} (${reason}): \`pnpm db:start\` starts one.`,
    );
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
};

const url = postgresUrl();

if (url === undefined) {
  console.error("No POSTGRES_URL in the shell, .env.database or .env: run `pnpm bootstrap`.");
  process.exitCode = 1;
} else {
  await report(url);
}
