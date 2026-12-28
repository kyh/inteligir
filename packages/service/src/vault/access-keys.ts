import { createHash, randomBytes } from "node:crypto";
import type { AccessKeyKind } from "@repo/contract/vault/vault-schema";
import { db } from "@repo/db/drizzle-client";
import { accessKey } from "@repo/db/drizzle-schema";
import { and, desc, eq } from "drizzle-orm";

const prefixOf = (kind: AccessKeyKind) => `${kind}_`;

const hashOf = (key: string) => createHash("sha256").update(key).digest("base64url");

/** The key itself is answered this once: only its hash is kept. */
export const createAccessKey = async (kind: AccessKeyKind, name: string) => {
  const key = `${prefixOf(kind)}${randomBytes(32).toString("base64url")}`;
  await db.insert(accessKey).values({ hash: hashOf(key), kind, name });

  return key;
};

export const listAccessKeys = async () =>
  await db
    .select({
      createdAt: accessKey.createdAt,
      id: accessKey.id,
      kind: accessKey.kind,
      name: accessKey.name,
      usedAt: accessKey.usedAt,
    })
    .from(accessKey)
    .orderBy(desc(accessKey.createdAt), desc(accessKey.id));

export const deleteAccessKey = async (id: string) => {
  await db.delete(accessKey).where(eq(accessKey.id, id));
};

/** Whether it is a key of this kind. Says that it was used now. */
export const spendAccessKey = async (kind: AccessKeyKind, key: string) => {
  if (!key.startsWith(prefixOf(kind))) {
    return false;
  }

  const used = await db
    .update(accessKey)
    .set({ usedAt: new Date() })
    .where(and(eq(accessKey.hash, hashOf(key)), eq(accessKey.kind, kind)))
    .returning({ id: accessKey.id });

  return used.length > 0;
};
