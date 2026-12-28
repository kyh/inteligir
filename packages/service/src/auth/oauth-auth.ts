import { createHash } from "node:crypto";

import { CONNECTOR_PATH } from "@repo/contract/paths";
import { oauthAccessToken, oauthClient, oauthConsent } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { getConfirmationJkt } from "better-auth/oauth2";
import { and, eq } from "drizzle-orm";

import { APP_URL } from "../app-url.ts";

export const OAUTH_ISSUER = `${APP_URL}/api/auth`;

export const READ_SCOPE = "vault:read";
export const CHANGE_SCOPE = "vault";

/** The one thing an assistant connects to. */
export const CONNECTOR = {
  metadataUrl: `${APP_URL}/.well-known/oauth-protected-resource${CONNECTOR_PATH}`,
  scopes: [READ_SCOPE, CHANGE_SCOPE, "offline_access"],
  title: "Obsidian vault",
  url: `${APP_URL}${CONNECTOR_PATH}`,
} as const;

export const OAUTH_TOKEN_PREFIX = "ito_";

export const hashOAuthToken = (token: string) =>
  createHash("sha256").update(token).digest("base64url");

const CIMD_DISCOVERY = "cimd";
const NAME_MAX_LENGTH = 60;

export interface AssistantIdentity {
  readonly name: string;
  readonly verifiedDomain: string | null;
}

export const assistantIdentity = (client: {
  readonly clientDiscoveryId: string | null;
  readonly clientId: string;
  readonly name: string | null;
}) => {
  const verifiedDomain =
    client.clientDiscoveryId === CIMD_DISCOVERY && URL.canParse(client.clientId)
      ? new URL(client.clientId).host
      : null;

  const claimed = (client.name ?? "").trim().slice(0, NAME_MAX_LENGTH);

  return {
    name: claimed === "" ? (verifiedDomain ?? "An assistant") : claimed,
    verifiedDomain,
  } satisfies AssistantIdentity;
};

type ConnectorAuth =
  | {
      readonly ok: true;
      readonly canChange: boolean;
      /** The key its token is bound to, when it asked for that. */
      readonly dpopKey: string | null;
    }
  | { readonly ok: false; readonly message: string };

const refuse = (message: string) => ({ message, ok: false }) satisfies ConnectorAuth;

export const authenticateConnectorToken = async (token: string) => {
  if (!token.startsWith(OAUTH_TOKEN_PREFIX)) {
    return refuse("That isn't an access token for this vault.");
  }

  const [found] = await db
    .select({
      client: {
        disabled: oauthClient.disabled,
      },
      consent: { scopes: oauthConsent.scopes },
      token: {
        confirmation: oauthAccessToken.confirmation,
        expiresAt: oauthAccessToken.expiresAt,
        resources: oauthAccessToken.resources,
        revoked: oauthAccessToken.revoked,
        scopes: oauthAccessToken.scopes,
        userId: oauthAccessToken.userId,
      },
    })
    .from(oauthAccessToken)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthAccessToken.clientId))
    .leftJoin(
      oauthConsent,
      and(
        eq(oauthConsent.clientId, oauthAccessToken.clientId),
        eq(oauthConsent.userId, oauthAccessToken.userId),
      ),
    )
    .where(eq(oauthAccessToken.token, hashOAuthToken(token.slice(OAUTH_TOKEN_PREFIX.length))))
    .limit(1);

  if (found === undefined) {
    return refuse("That isn't an access token for this vault.");
  }

  const { client, consent, token: presented } = found;

  if (presented.revoked !== null || presented.expiresAt === null) {
    return refuse("This access token has expired or was revoked.");
  }

  if (presented.expiresAt.getTime() <= Date.now()) {
    return refuse("This access token has expired or was revoked.");
  }

  if (presented.resources?.includes(CONNECTOR.url) !== true) {
    return refuse("This access token isn't for this vault.");
  }

  if (consent === null || presented.userId === null) {
    return refuse("This assistant was disconnected. Connect it again.");
  }

  if (client.disabled === true) {
    return refuse("This assistant has been turned off.");
  }

  const allows = (scope: string) =>
    presented.scopes.includes(scope) && consent.scopes.includes(scope);

  if (!allows(READ_SCOPE) && !allows(CHANGE_SCOPE)) {
    return refuse("This assistant was allowed nothing here. Connect it again.");
  }

  return {
    canChange: allows(CHANGE_SCOPE),
    dpopKey: getConfirmationJkt(presented.confirmation) ?? null,
    ok: true,
  } satisfies ConnectorAuth;
};
