import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { relations } from "./drizzle-relations.ts";
import { postgresUrl } from "./env.ts";

const client = postgres(postgresUrl() ?? "postgresql://postgres:postgres@127.0.0.1:1/postgres", {
  // WARNING: a serverless instance that keeps idle connections holds pooler slots it will never use again.
  idle_timeout: 10,
  max: 10,
  // WARNING: Supabase's pooler never answers some queries sent on a connection that still waits for one.
  max_pipeline: 1,
  // WARNING: production POSTGRES_URL is a transaction-mode pooler, which breaks server-side prepared statements.
  prepare: false,
  query_timeout: 30,
});

export const db = drizzle({ client, relations });

/**
 * The database handle, for a helper that takes one.
 *
 * @public
 */
export type Db = typeof db;

/**
 * The handle a `db.transaction` callback receives.
 *
 * @public
 */
export type DbTransaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * What a query helper takes so it runs inside a transaction or outside one.
 *
 * @public
 */
export type DbExecutor = Db | DbTransaction;
