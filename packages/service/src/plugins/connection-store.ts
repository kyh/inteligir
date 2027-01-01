import { getVaultDb } from "@repo/db/drizzle-client";
import { bookmark, connection } from "@repo/db/drizzle-schema-vault";
import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import type { z } from "zod";

import { deriveSecret } from "../auth/site-secret.ts";
import type { PluginRefusalError } from "./plugin-refusal-error.ts";

/** A source of bookmarks a person connects with an account of theirs. */
export type ConnectedSource = (typeof connection.$inferSelect)["source"];

const sealingKey = async () => await deriveSecret("connections");

type Secrets = z.infer<ReturnType<typeof z.json>>;

const seal = async (secrets: Secrets) =>
  await symmetricEncrypt({ data: JSON.stringify(secrets), key: await sealingKey() });

/** What opens the account, as `keepConnection` kept it, or null while it isn't set up. */
export const readSecrets = async <Opened>(
  userId: string,
  source: ConnectedSource,
  schema: z.ZodType<Opened>,
) => {
  const [row] = await getVaultDb(userId)
    .select({ sealed: connection.sealed })
    .from(connection)
    .where(eq(connection.source, source));

  return row === undefined
    ? null
    : schema.parse(
        JSON.parse(await symmetricDecrypt({ data: row.sealed, key: await sealingKey() })),
      );
};

type Known = Partial<Pick<typeof connection.$inferInsert, "account" | "checkedAt" | "problem">>;

/** Keeps what opens the account, encrypted, and what else is `known` of it now. */
export const keepConnection = async (
  userId: string,
  source: ConnectedSource,
  secrets: Secrets,
  known: Known = {},
) => {
  const row = { ...known, sealed: await seal(secrets) };

  await getVaultDb(userId)
    .insert(connection)
    .values({ ...row, source })
    .onConflictDoUpdate({ set: row, target: connection.source });
};

export const readConnection = async (userId: string, source: ConnectedSource) => {
  const [row] = await getVaultDb(userId)
    .select({
      account: connection.account,
      checkedAt: connection.checkedAt,
      problem: connection.problem,
    })
    .from(connection)
    .where(eq(connection.source, source));

  return row ?? null;
};

const learn = async (userId: string, source: ConnectedSource, known: Known) => {
  await getVaultDb(userId).update(connection).set(known).where(eq(connection.source, source));
};

export const markChecked = async (userId: string, source: ConnectedSource) => {
  await learn(userId, source, { checkedAt: new Date(), problem: null });
};

/** Keeps why the source gave nothing, for the owner. One signed out is no longer an account to read. */
export const keepRefusal = async (
  userId: string,
  source: ConnectedSource,
  { message: problem, signedOut }: PluginRefusalError,
) => {
  await learn(userId, source, signedOut ? { account: null, problem } : { problem });
};

/** Forgets the account and what was found there. Notes in the vault stay. */
export const forgetConnection = async (userId: string, source: ConnectedSource) => {
  const db = getVaultDb(userId);

  await db.batch([
    db.delete(connection).where(eq(connection.source, source)),
    db.delete(bookmark).where(eq(bookmark.source, source)),
  ]);
};
