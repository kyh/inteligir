import { createHash } from "node:crypto";

import { CONNECTOR_PATH, VAULT_CONNECTOR_PATH } from "@repo/contract/connector";
import { oauthAccessToken, oauthClient, oauthConsent } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { getConfirmationJkt } from "better-auth/oauth2";
import { and, eq, sql } from "drizzle-orm";

import { APP_URL } from "../app-url.ts";
import { env } from "../env.ts";
import type { WorkspaceScope } from "../workspace/workspace-principal.ts";

export const OAUTH_ISSUER = `${APP_URL}/api/auth`;

/** One thing an assistant connects to: an address, the scopes that open it and a consent of its own. */
export interface ConnectorResource {
  readonly metadataUrl: string;
  /** What it is in a sentence to the person. */
  readonly noun: "vault" | "workspace";
  /**
   * Kept on each consent and token. An assistant can be one client to every connector here, and
   * without it the consent for one would overwrite the other's.
   */
  readonly reference: string | null;
  readonly scopes: readonly string[];
  readonly title: string;
  readonly url: string;
}

const resourceAt = (path: string) => ({
  metadataUrl: `${APP_URL}/.well-known/oauth-protected-resource${path}`,
  url: `${APP_URL}${path}`,
});

const WORKSPACE_SCOPES: readonly WorkspaceScope[] = ["workspace:read", "workspace"];

type VaultScope = "vault" | "vault:read";

const VAULT_SCOPES: readonly VaultScope[] = ["vault:read", "vault"];

export const WORKSPACE_RESOURCE: ConnectorResource = {
  ...resourceAt(CONNECTOR_PATH),
  noun: "workspace",
  reference: null,
  scopes: [...WORKSPACE_SCOPES, "offline_access"],
  title: "Inteligir",
};

export const VAULT_RESOURCE: ConnectorResource = {
  ...resourceAt(VAULT_CONNECTOR_PATH),
  noun: "vault",
  reference: "vault",
  scopes: [...VAULT_SCOPES, "offline_access"],
  title: "Obsidian vault",
};

export const CONNECTOR_RESOURCES: readonly ConnectorResource[] = env.VAULT_ENABLED
  ? [WORKSPACE_RESOURCE, VAULT_RESOURCE]
  : [WORKSPACE_RESOURCE];

export const workspaceScopesOf = (granted: readonly string[]) =>
  WORKSPACE_SCOPES.filter((scope) => granted.includes(scope));

const vaultScopesOf = (granted: readonly string[]) =>
  VAULT_SCOPES.filter((scope) => granted.includes(scope));

/** The connector a set of scopes is for. */
export const resourceOfScopes = (scopes: readonly string[]) =>
  vaultScopesOf(scopes).length > 0 ? VAULT_RESOURCE : WORKSPACE_RESOURCE;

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

/** What an assistant was let into, and by whom. */
export interface ConnectorGrant {
  readonly accountId: string;
  readonly clientId: string;
  readonly clientName: string;
  readonly grantId: string;
  readonly scopes: readonly string[];
}

type ConnectorAuth =
  | {
      readonly ok: true;
      readonly grant: ConnectorGrant;
      readonly dpopKey: string | null;
    }
  | { readonly ok: false; readonly message: string };

const refuse = (message: string) => ({ message, ok: false }) satisfies ConnectorAuth;

export const authenticateConnectorToken = async (token: string, resource: ConnectorResource) => {
  if (!token.startsWith(OAUTH_TOKEN_PREFIX)) {
    return refuse(`That isn't an access token for this ${resource.noun}.`);
  }

  const [found] = await db
    .select({
      client: {
        clientDiscoveryId: oauthClient.clientDiscoveryId,
        clientId: oauthClient.clientId,
        disabled: oauthClient.disabled,
        name: oauthClient.name,
      },
      consent: { id: oauthConsent.id, scopes: oauthConsent.scopes },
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
        sql`${oauthConsent.referenceId} is not distinct from ${oauthAccessToken.referenceId}`,
      ),
    )
    .where(eq(oauthAccessToken.token, hashOAuthToken(token.slice(OAUTH_TOKEN_PREFIX.length))))
    .limit(1);

  if (found === undefined) {
    return refuse(`That isn't an access token for this ${resource.noun}.`);
  }

  const { client, consent, token: presented } = found;

  if (presented.revoked !== null || presented.expiresAt === null) {
    return refuse("This access token has expired or was revoked.");
  }

  if (presented.expiresAt.getTime() <= Date.now()) {
    return refuse("This access token has expired or was revoked.");
  }

  if (presented.resources?.includes(resource.url) !== true) {
    return refuse(`This access token isn't for this ${resource.noun}.`);
  }

  if (consent === null || presented.userId === null) {
    return refuse("This assistant was disconnected. Connect it again.");
  }

  if (client.disabled === true) {
    return refuse("This assistant has been turned off.");
  }

  const scopes = presented.scopes.filter(
    (scope) => consent.scopes.includes(scope) && resource.scopes.includes(scope),
  );

  if (!scopes.some((scope) => scope !== "offline_access")) {
    return refuse(
      `This assistant's connection reaches nothing in the ${resource.noun}. Connect it again.`,
    );
  }

  return {
    dpopKey: getConfirmationJkt(presented.confirmation) ?? null,
    grant: {
      accountId: presented.userId,
      clientId: client.clientId,
      clientName: assistantIdentity(client).name,
      grantId: consent.id,
      scopes,
    },
    ok: true,
  } satisfies ConnectorAuth;
};
