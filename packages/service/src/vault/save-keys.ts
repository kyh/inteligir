import { createHash, randomBytes, randomUUID } from "node:crypto";

import { db } from "@repo/db/drizzle-client";
import { vaultSaveKey } from "@repo/db/vault-schema";
import { and, desc, eq } from "drizzle-orm";

const PREFIX = "save_";

const hashOf = (key: string) => createHash("sha256").update(key).digest("base64url");

/** The key itself is answered this once: only its hash is kept. */
export const createSaveKey = async (accountId: string, name: string) => {
  const key = `${PREFIX}${randomBytes(32).toString("base64url")}`;
  await db.insert(vaultSaveKey).values({ accountId, hash: hashOf(key), id: randomUUID(), name });

  return key;
};

export const listSaveKeys = async (accountId: string) => {
  const rows = await db
    .select()
    .from(vaultSaveKey)
    .where(eq(vaultSaveKey.accountId, accountId))
    .orderBy(desc(vaultSaveKey.createdAt), desc(vaultSaveKey.id));

  return rows.map(({ createdAt, id, name, usedAt }) => ({
    createdAt: createdAt.getTime(),
    id,
    name,
    usedAt: usedAt?.getTime() ?? null,
  }));
};

export const deleteSaveKey = async (accountId: string, id: string) => {
  const deleted = await db
    .delete(vaultSaveKey)
    .where(and(eq(vaultSaveKey.accountId, accountId), eq(vaultSaveKey.id, id)))
    .returning({ id: vaultSaveKey.id });

  return deleted.length > 0;
};

/** Whose key it is, or null. Says that it was used now. */
export const spendSaveKey = async (key: string) => {
  if (!key.startsWith(PREFIX)) {
    return null;
  }

  const [used] = await db
    .update(vaultSaveKey)
    .set({ usedAt: new Date() })
    .where(eq(vaultSaveKey.hash, hashOf(key)))
    .returning({
      accountId: vaultSaveKey.accountId,
      id: vaultSaveKey.id,
      name: vaultSaveKey.name,
    });

  return used ?? null;
};
