import { withDatabase } from "../src/run-databases.ts";

const url = process.env.POSTGRES_URL;

if (url === undefined || url === "") {
  throw new Error("No POSTGRES_URL in the shell, .env.database or .env: run `pnpm bootstrap`.");
}

console.log(`TEST_POSTGRES_URL=${withDatabase(url, "suites")}`);
