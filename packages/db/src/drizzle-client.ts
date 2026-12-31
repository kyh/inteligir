import { createClient, LibsqlBatchError } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { fetch as undiciFetch } from "undici";

import { relations } from "./drizzle-relations.ts";
import { databaseAuthToken, databaseUrl, hasAccounts } from "./env.ts";
import { vaultPlace } from "./vault-url.ts";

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

const createDb = (url: string) => {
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
  if (instance === undefined) {
    const url = databaseUrl();

    if (url === undefined) {
      throw new Error("Missing TURSO_DATABASE_URL");
    }

    instance = createDb(url);
  }

  return instance;
};

const vaultDbs = new Map<string, Db>();

/**
 * The database that holds one person's vault, whose tables name nobody. On a site with accounts it is
 * theirs alone, made as they sign in. A site with one owner keeps the vault beside its own tables.
 */
export const getVaultDb = (userId: string) => {
  if (!hasAccounts()) {
    return getDb();
  }

  const open = vaultDbs.get(userId) ?? createDb(vaultPlace(userId).url);
  vaultDbs.set(userId, open);

  return open;
};

/** Lets go of a person's database, before it is deleted. */
export const closeVaultDb = (userId: string) => {
  vaultDbs.get(userId)?.$client.close();
  vaultDbs.delete(userId);
};

/** Whether a batch was refused by a constraint on its first statement. */
export const isFirstRefused = (cause: unknown) =>
  cause instanceof LibsqlBatchError &&
  cause.statementIndex === 0 &&
  cause.code.startsWith("SQLITE_CONSTRAINT");
