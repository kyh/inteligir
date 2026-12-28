import {
  oauthAccessToken,
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
} from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import type { Tx } from "@repo/db/drizzle-client";
import { and, desc, eq, lt, notExists, sql } from "drizzle-orm";

import { assistantIdentity, VAULT_RESOURCE } from "./oauth-auth.ts";

export const listAssistants = async (userId: string) => {
  const rows = await db
    .select({
      clientDiscoveryId: oauthClient.clientDiscoveryId,
      clientId: oauthClient.clientId,
      createdAt: oauthConsent.createdAt,
      grantId: oauthConsent.id,
      name: oauthClient.name,
      reference: oauthConsent.referenceId,
      scopes: oauthConsent.scopes,
    })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(eq(oauthConsent.userId, userId))
    .orderBy(desc(oauthConsent.createdAt), desc(oauthConsent.id));

  return rows.map((row) => {
    const reaches =
      row.reference === VAULT_RESOURCE.reference ? ("vault" as const) : ("workspace" as const);

    return {
      clientName: assistantIdentity(row).name,
      createdAt: row.createdAt?.getTime() ?? 0,
      grantId: row.grantId,
      // Each connector's scope to change is named as the thing it changes.
      mayChange: row.scopes.includes(reaches),
      reaches,
    };
  });
};

const revokeGrants = async (tx: Tx, userId: string, grantId: string) => {
  const grants = await tx
    .select({
      clientId: oauthConsent.clientId,
      id: oauthConsent.id,
      reference: oauthConsent.referenceId,
    })
    .from(oauthConsent)
    .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.id, grantId)))
    .for("update");

  for (const grant of grants) {
    const minted = (table: typeof oauthAccessToken | typeof oauthRefreshToken) =>
      and(
        eq(table.clientId, grant.clientId),
        eq(table.userId, userId),
        sql`${table.referenceId} is not distinct from ${grant.reference}`,
      );

    await tx.delete(oauthAccessToken).where(minted(oauthAccessToken));
    await tx.delete(oauthRefreshToken).where(minted(oauthRefreshToken));
    await tx.delete(oauthConsent).where(eq(oauthConsent.id, grant.id));
    await tx
      .update(oauthClient)
      .set({ updatedAt: new Date() })
      .where(eq(oauthClient.clientId, grant.clientId));
  }

  return grants.length;
};

export const revokeAssistant = async (userId: string, grantId: string) =>
  (await db.transaction(async (tx) => await revokeGrants(tx, userId, grantId))) > 0;

const UNNAMED_REGISTRATION_MS = 24 * 60 * 60 * 1000;

const unnamedBy = (
  table: typeof oauthConsent | typeof oauthAccessToken | typeof oauthRefreshToken,
) =>
  notExists(
    db
      .select({ clientId: table.clientId })
      .from(table)
      .where(eq(table.clientId, oauthClient.clientId)),
  );

export const pruneUnnamedRegistrations = async (now: number) => {
  const pruned = await db
    .delete(oauthClient)
    .where(
      and(
        lt(oauthClient.updatedAt, new Date(now - UNNAMED_REGISTRATION_MS)),
        unnamedBy(oauthConsent),
        unnamedBy(oauthAccessToken),
        unnamedBy(oauthRefreshToken),
      ),
    )
    .returning({ clientId: oauthClient.clientId });

  return pruned.length;
};
