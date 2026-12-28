import { createHash, generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";

import { CONNECTOR_CONSENT_PATH } from "@repo/contract/connector";
import { SIGN_IN_PATH } from "@repo/contract/workspace-page";
import assert from "node:assert/strict";
import { z } from "zod";

import { OAUTH_ISSUER, VAULT_RESOURCE, WORKSPACE_RESOURCE } from "../auth/oauth-auth.ts";
import type { ConnectorResource } from "../auth/oauth-auth.ts";
import { handleConnectorRequest } from "../mcp/connector-server.ts";
import { handleVaultConnectorRequest } from "../mcp/vault-connector.ts";
import { authFetch, ORIGIN } from "./auth-requests.test-utils.ts";

const registeredSchema = z.object({ client_id: z.string() });
const answeredSchema = z.object({ redirect: z.literal(true), url: z.string() });

const tokensSchema = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  refresh_token: z.string(),
  scope: z.string(),
  token_type: z.string(),
});

type Tokens = z.infer<typeof tokensSchema>;

const form = (fields: Record<string, string>) => ({
  body: new URLSearchParams(fields).toString(),
  headers: { "content-type": "application/x-www-form-urlencoded" },
  method: "POST" as const,
});

const TOKEN_URL = `${OAUTH_ISSUER}/oauth2/token`;

const ecPublicJwkSchema = z.object({
  crv: z.string(),
  kty: z.string(),
  x: z.string(),
  y: z.string(),
});

const base64url = (text: string) => Buffer.from(text).toString("base64url");

interface ProofClaims {
  readonly ath: string | undefined;
  readonly htm: string;
  readonly htu: string;
  readonly iat: number;
  readonly jti: string;
}

export interface DpopKey {
  readonly proof: (method: string, url: string, accessToken?: string) => string;
}

export const dpopKey = (): DpopKey => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = ecPublicJwkSchema.parse(publicKey.export({ format: "jwk" }));

  return {
    proof: (method, url, accessToken) => {
      const claims: ProofClaims = {
        ath:
          accessToken === undefined
            ? undefined
            : createHash("sha256").update(accessToken).digest("base64url"),
        htm: method,
        htu: url,
        iat: Math.floor(Date.now() / 1000),
        jti: randomUUID(),
      };

      const header = JSON.stringify({ alg: "ES256", jwk, typ: "dpop+jwt" });
      const input = `${base64url(header)}.${base64url(JSON.stringify(claims))}`;

      const signature = sign("sha256", Buffer.from(input), {
        dsaEncoding: "ieee-p1363",
        key: privateKey,
      });

      return `${input}.${signature.toString("base64url")}`;
    },
  };
};

export const registerAssistant = async (name: string, redirectUri: string) => {
  const response = await authFetch("/oauth2/register", {
    body: JSON.stringify({
      client_name: name,
      grant_types: ["authorization_code", "refresh_token"],
      redirect_uris: [redirectUri],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
    headers: { "content-type": "application/json" },
    method: "POST",
  });

  assert.strictEqual(response.status, 201);

  return registeredSchema.parse(await response.json()).client_id;
};

interface Connecting {
  readonly cookie: string;
  readonly scope: string;
  readonly allowed: string;
  readonly dpop?: DpopKey;
  readonly registered?: string;
  readonly resource?: ConnectorResource;
}

export const connectSignedOut = async (name: string) => {
  const redirectUri = `https://${name.toLowerCase()}.example/callback`;
  const clientId = await registerAssistant(name, redirectUri);

  const authorize = new URLSearchParams({
    client_id: clientId,
    code_challenge: createHash("sha256").update(randomBytes(32)).digest("base64url"),
    code_challenge_method: "S256",
    redirect_uri: redirectUri,
    resource: WORKSPACE_RESOURCE.url,
    response_type: "code",
    scope: "workspace:read",
    state: randomBytes(8).toString("hex"),
  });

  const asked = await authFetch(`/oauth2/authorize?${authorize.toString()}`);
  const signInPage = new URL(asked.headers.get("location") ?? "", ORIGIN);
  assert.strictEqual(signInPage.pathname, SIGN_IN_PATH);

  return signInPage.search.slice(1);
};

export const connectAssistant = async (
  name: string,
  { allowed, cookie, dpop, registered, resource = WORKSPACE_RESOURCE, scope }: Connecting,
) => {
  const redirectUri = `https://${name.toLowerCase()}.example/callback`;
  const clientId = registered ?? (await registerAssistant(name, redirectUri));
  const verifier = randomBytes(32).toString("base64url");
  const state = randomBytes(8).toString("hex");

  const authorize = new URLSearchParams({
    client_id: clientId,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    redirect_uri: redirectUri,
    resource: resource.url,
    response_type: "code",
    scope,
    state,
  });

  const asked = await authFetch(`/oauth2/authorize?${authorize.toString()}`, {
    headers: { cookie },
  });

  const consentPage = new URL(asked.headers.get("location") ?? "", ORIGIN);
  assert.strictEqual(consentPage.pathname, CONNECTOR_CONSENT_PATH);

  const answered = await authFetch("/oauth2/consent", {
    body: JSON.stringify({
      accept: true,
      oauth_query: consentPage.search.slice(1),
      scope: allowed,
    }),
    headers: { "content-type": "application/json", cookie, origin: ORIGIN },
    method: "POST",
  });

  assert.strictEqual(answered.status, 200);
  const back = new URL(answeredSchema.parse(await answered.json()).url);
  assert.strictEqual(back.searchParams.get("state"), state);

  const exchange = form({
    client_id: clientId,
    code: back.searchParams.get("code") ?? "",
    code_verifier: verifier,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
    resource: resource.url,
  });

  const traded = await authFetch(
    "/oauth2/token",
    dpop === undefined
      ? exchange
      : { ...exchange, headers: { ...exchange.headers, dpop: dpop.proof("POST", TOKEN_URL) } },
  );

  assert.strictEqual(traded.status, 200);

  return { clientId, tokens: tokensSchema.parse(await traded.json()) } satisfies {
    readonly clientId: string;
    readonly tokens: Tokens;
  };
};

export const refreshTokens = async (
  clientId: string,
  refreshToken: string,
  resource: ConnectorResource = WORKSPACE_RESOURCE,
) =>
  await authFetch(
    "/oauth2/token",
    form({
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      resource: resource.url,
    }),
  );

export const tokensOf = async (response: Response) => tokensSchema.parse(await response.json());

interface ConnectorInit {
  readonly bearer?: string;
  readonly body?: JsonRpcBody;
  readonly headers?: Readonly<Record<string, string>>;
  readonly method?: "DELETE" | "GET" | "POST";
  readonly proof?: string;
  readonly resource?: ConnectorResource;
}

type JsonRpcBody = z.infer<ReturnType<typeof z.json>>;

export const connectorFetch = async ({
  bearer,
  body,
  headers = {},
  method = "POST",
  proof,
  resource = WORKSPACE_RESOURCE,
}: ConnectorInit) => {
  const sent = new Headers({
    accept: "application/json, text/event-stream",
    "content-type": "application/json",
    "mcp-protocol-version": "2025-06-18",
  });

  if (bearer !== undefined) {
    sent.set("authorization", `Bearer ${bearer}`);
  }

  if (proof !== undefined) {
    sent.set("dpop", proof);
  }

  for (const [name, value] of Object.entries(headers)) {
    sent.set(name, value);
  }

  const door = resource === VAULT_RESOURCE ? handleVaultConnectorRequest : handleConnectorRequest;

  return await door(
    new Request(resource.url, {
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: sent,
      method,
    }),
  );
};

let rpcId = 0;

export const rpc = (method: string, params: JsonRpcBody = {}) => {
  rpcId += 1;

  return { id: rpcId, jsonrpc: "2.0", method, params } satisfies JsonRpcBody;
};
