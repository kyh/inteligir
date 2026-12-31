import {
  oauthAccessToken,
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
} from "@repo/db/drizzle-schema-auth";
import { getSiteDb } from "@repo/db/drizzle-client";
import { and, desc, eq, lt, notExists } from "drizzle-orm";

import { assistantIdentity, CHANGE_SCOPE } from "./connector-token.ts";

export const listAssistants = async (userId: string) => {
  const rows = await getSiteDb()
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
    .where(eq(oauthConsent.userId, userId))
    .orderBy(desc(oauthConsent.createdAt), desc(oauthConsent.id));

  return rows.map((row) => ({
    canChange: row.scopes.includes(CHANGE_SCOPE),
    connectedAt: row.createdAt ?? new Date(0),
    id: row.id,
    name: assistantIdentity(row).name,
  }));
};

/** Ends an assistant's access at once, with every token it holds. */
export const disconnectAssistant = async (userId: string, id: string) => {
  const db = getSiteDb();
  const isIt = and(eq(oauthConsent.id, id), eq(oauthConsent.userId, userId));

  const [consent] = await db
    .select({ clientId: oauthConsent.clientId })
    .from(oauthConsent)
    .where(isIt);

  if (consent === undefined) {
    return;
  }

  const { clientId } = consent;

  await db.batch([
    db.delete(oauthConsent).where(isIt),
    db
      .delete(oauthAccessToken)
      .where(and(eq(oauthAccessToken.clientId, clientId), eq(oauthAccessToken.userId, userId))),
    db
      .delete(oauthRefreshToken)
      .where(and(eq(oauthRefreshToken.clientId, clientId), eq(oauthRefreshToken.userId, userId))),
    db.update(oauthClient).set({ updatedAt: new Date() }).where(eq(oauthClient.clientId, clientId)),
  ]);
};

const UNNAMED_REGISTRATION_MS = 24 * 60 * 60 * 1000;

const unnamedBy = (
  table: typeof oauthConsent | typeof oauthAccessToken | typeof oauthRefreshToken,
) =>
  notExists(
    getSiteDb()
      .select({ clientId: table.clientId })
      .from(table)
      .where(eq(table.clientId, oauthClient.clientId)),
  );

/** Anyone can register as an assistant. One that nobody let in is forgotten after a day. */
export const pruneUnnamedRegistrations = async (now: number) => {
  await getSiteDb()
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
