import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider";
import { oauthProviderResourceClient } from "@better-auth/oauth-provider/resource-client";

import { getAuth } from "./auth.ts";
import { env } from "../env.ts";
import { OAUTH_ISSUER, VAULT_RESOURCE, WORKSPACE_RESOURCE } from "./oauth-auth.ts";
import type { ConnectorResource } from "./oauth-auth.ts";

const DISCOVERY_HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": "public, max-age=3600",
};

export const discoveryPreflightResponse = () =>
  new Response(null, {
    headers: {
      "access-control-allow-headers": "mcp-protocol-version",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-origin": "*",
      "access-control-max-age": "3600",
    },
    status: 204,
  });

const metadataOf = async (resource: ConnectorResource) =>
  Response.json(
    await oauthProviderResourceClient(getAuth())
      .getActions()
      .getProtectedResourceMetadata({
        authorization_servers: [OAUTH_ISSUER],
        bearer_methods_supported: ["header"],
        resource: resource.url,
        resource_name: resource.title,
        scopes_supported: [...resource.scopes],
      }),
    { headers: DISCOVERY_HEADERS },
  );

export const protectedResourceMetadataResponse = async () => await metadataOf(WORKSPACE_RESOURCE);

export const vaultResourceMetadataResponse = async () =>
  env.VAULT_ENABLED ? await metadataOf(VAULT_RESOURCE) : new Response("not found", { status: 404 });

export const authorizationServerMetadataResponse = async (request: Request) =>
  await oauthProviderAuthServerMetadata(getAuth(), { headers: DISCOVERY_HEADERS })(request);
