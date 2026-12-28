import { createHash, randomBytes, randomUUID } from "node:crypto";

import type { AccessKey, AccessKeyKind } from "@repo/contract/rpc/vault-contract";
import { db } from "@repo/db/drizzle-client";
import { accessKey } from "@repo/db/site-schema";
import { and, desc, eq } from "drizzle-orm";

const prefixOf = (kind: AccessKeyKind) => `${kind}_`;

const hashOf = (key: string) => createHash("sha256").update(key).digest("base64url");

/** The key itself is answered this once: only its hash is kept. */
export const createAccessKey = async (kind: AccessKeyKind, name: string) => {
  const key = `${prefixOf(kind)}${randomBytes(32).toString("base64url")}`;
  await db.insert(accessKey).values({ hash: hashOf(key), id: randomUUID(), kind, name });

  return key;
};

export const listAccessKeys = async (): Promise<AccessKey[]> => {
  const rows = await db
    .select()
    .from(accessKey)
    .orderBy(desc(accessKey.createdAt), desc(accessKey.id));

  return rows.map(({ createdAt, id, kind, name, usedAt }) => ({
    createdAt: createdAt.getTime(),
    id,
    kind,
    name,
    usedAt: usedAt?.getTime() ?? null,
  }));
};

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
