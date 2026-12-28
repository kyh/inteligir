import {
  oauthAccessToken,
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
} from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { and, desc, eq, lt, notExists } from "drizzle-orm";

import { assistantIdentity, CHANGE_SCOPE } from "./oauth-auth.ts";

export const listAssistants = async () => {
  const rows = await db
    .select({
      clientDiscoveryId: oauthClient.clientDiscoveryId,
      clientId: oauthClient.clientId,
      createdAt: oauthConsent.createdAt,
      id: oauthConsent.id,
      name: oauthClient.name,
      scopes: oauthConsent.scopes,
    })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .orderBy(desc(oauthConsent.createdAt), desc(oauthConsent.id));

  return rows.map((row) => ({
    canChange: row.scopes.includes(CHANGE_SCOPE),
    connectedAt: row.createdAt?.getTime() ?? 0,
    id: row.id,
    name: assistantIdentity(row).name,
  }));
};

/** Ends an assistant's access at once, with every token it holds. */
export const disconnectAssistant = async (id: string) => {
  await db.transaction(async (tx) => {
    const [consent] = await tx
      .delete(oauthConsent)
      .where(eq(oauthConsent.id, id))
      .returning({ clientId: oauthConsent.clientId });

    if (consent === undefined) {
      return;
    }

    const { clientId } = consent;
    await tx.delete(oauthAccessToken).where(eq(oauthAccessToken.clientId, clientId));
    await tx.delete(oauthRefreshToken).where(eq(oauthRefreshToken.clientId, clientId));
    // Kept a day more, so an assistant that remembers its registration can connect again.
    await tx
      .update(oauthClient)
      .set({ updatedAt: new Date() })
      .where(eq(oauthClient.clientId, clientId));
  });
};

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

/** Anyone can register as an assistant. One that nobody let in is forgotten after a day. */
export const pruneUnnamedRegistrations = async (now: number) => {
  await db
    .delete(oauthClient)
    .where(
      and(
        lt(oauthClient.updatedAt, new Date(now - UNNAMED_REGISTRATION_MS)),
        unnamedBy(oauthConsent),
        unnamedBy(oauthAccessToken),
        unnamedBy(oauthRefreshToken),
      ),
    );
};
