import type { Config } from "drizzle-kit";

import { directPostgresUrl } from "./src/env.ts";

const url = directPostgresUrl();

if (url === undefined) {
  throw new Error("Missing POSTGRES_URL");
}

const withLockTimeout = (connectionUrl: string) => {
  const parsed = new URL(connectionUrl);
  const options = parsed.searchParams.get("options");
  const kept = options === null || options === "" ? "" : `${options} `;
  parsed.searchParams.set("options", `${kept}-c lock_timeout=5s`);

  return parsed.toString();
};

export default {
  dbCredentials: {
    url: withLockTimeout(url),
  },
  dialect: "postgresql",
  schema: "./src/*-schema.ts",
  schemaFilter: ["public"],
} satisfies Config;
