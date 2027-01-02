import { createHash, randomBytes } from "node:crypto";
import type { AccessKeyKind } from "@repo/contract/vault/vault-schema";
import { getSiteDb } from "@repo/db/drizzle-client";
import { accessKey } from "@repo/db/drizzle-schema-site";
import { and, desc, eq } from "drizzle-orm";

const prefixOf = (kind: AccessKeyKind) => `${kind}_`;

const hashOf = (key: string) => createHash("sha256").update(key).digest("base64url");

/** The key itself is answered this once: only its hash is kept. */
export const createAccessKey = async (userId: string, kind: AccessKeyKind, name: string) => {
  const key = `${prefixOf(kind)}${randomBytes(32).toString("base64url")}`;
  await getSiteDb()
    .insert(accessKey)
    .values({ hash: hashOf(key), kind, name, userId });

  return key;
};

export const listAccessKeys = async (userId: string) =>
  await getSiteDb()
    .select({
      createdAt: accessKey.createdAt,
      id: accessKey.id,
      kind: accessKey.kind,
      name: accessKey.name,
      usedAt: accessKey.usedAt,
    })
    .from(accessKey)
    .where(eq(accessKey.userId, userId))
    .orderBy(desc(accessKey.createdAt), desc(accessKey.id));

export const deleteAccessKey = async (userId: string, id: string) => {
  await getSiteDb()
    .delete(accessKey)
    .where(and(eq(accessKey.userId, userId), eq(accessKey.id, id)));
};

/** Which key of this kind it is, whose, and what they named it, or null. Says that it was used now. */
export const spendAccessKey = async (kind: AccessKeyKind, key: string) => {
  if (!key.startsWith(prefixOf(kind))) {
    return null;
  }

  const [used] = await getSiteDb()
    .update(accessKey)
    .set({ usedAt: new Date() })
    .where(and(eq(accessKey.hash, hashOf(key)), eq(accessKey.kind, kind)))
    .returning({ id: accessKey.id, name: accessKey.name, userId: accessKey.userId });

  return used ?? null;
};
