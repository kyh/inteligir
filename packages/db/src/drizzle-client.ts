import { createClient, LibsqlBatchError } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { fetch as undiciFetch } from "undici";

import { relations } from "./drizzle-relations.ts";
import { databaseAuthToken, databaseUrl } from "./env.ts";

const BUSY_TIMEOUT_MS = 5000;

const QUERY_TIMEOUT_MS = 30_000;

// WARNING: not the global fetch: Next replaces that with one that fails a query still open when a prerender ends.
const queryFetch = async (request: Request) =>
  await undiciFetch(request.url, {
    body: request.body === null ? null : await request.arrayBuffer(),
    headers: [...request.headers],
    method: request.method,
    signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
  });

const createDb = () => {
  const url = databaseUrl();

  if (url === undefined) {
    throw new Error("Missing TURSO_DATABASE_URL");
  }

  const client = createClient({
    authToken: databaseAuthToken(),
    fetch: queryFetch,
    timeout: BUSY_TIMEOUT_MS,
    url,
  });

  return drizzle({ client, relations });
};

/**
 * A database's handle. Statements that belong together go in one `batch`, never a `transaction`:
 * Turso ends one after 5 seconds, and on a local file two at once stop the whole process.
 */
export type Db = ReturnType<typeof createDb>;

let instance: Db | undefined;

/**
 * The site's database: who may sign in and what opens a vault. Opened on first use, since a build and
 * a prerender have none.
 */
export const getDb = () => {
  instance ??= createDb();

  return instance;
};

/**
 * The database that holds one person's vault, whose tables name nobody. A site with one owner keeps it
 * beside its own tables.
 */
// oxlint-disable-next-line no-unused-vars -- every caller says whose vault it means, so each can have a database of their own
export const getVaultDb = (userId: string) => getDb();

/** Whether a batch was refused by a constraint on its first statement. */
export const isFirstRefused = (cause: unknown) =>
  cause instanceof LibsqlBatchError &&
  cause.statementIndex === 0 &&
  cause.code.startsWith("SQLITE_CONSTRAINT");
