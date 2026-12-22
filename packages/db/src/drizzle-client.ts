import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { relations } from "./drizzle-relations.ts";
import { postgresUrl } from "./env.ts";

const connectionString = postgresUrl();

if (connectionString === undefined) {
  throw new Error("POSTGRES_URL must be set");
}

const client = postgres(connectionString, {
  idle_timeout: 10,
  max: 10,
  prepare: false,
});

export const db = drizzle({ client, relations });

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type DbExecutor = typeof db | Tx;
