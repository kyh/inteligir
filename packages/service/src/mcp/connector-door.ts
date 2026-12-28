import { z } from "zod";
import {
  createMcpHandler,
  INVALID_REQUEST,
  isJsonContentType,
  isLegacyRequest,
  originValidationResponse,
  PARSE_ERROR,
  readRequestBody,
  WebStandardStreamableHTTPServerTransport,
} from "@modelcontextprotocol/server";
import type { McpServer } from "@modelcontextprotocol/server";
import type { AccessTokenAuthorization } from "better-auth/oauth2";
import {
  createDpopReplayStore,
  DPOP_SIGNING_ALGORITHMS,
  enforceDpopBinding,
  isDpopBindingError,
  parseAccessTokenAuthorization,
} from "better-auth/oauth2";

import { APP_URL } from "../app-url.ts";
import { getAuth } from "../auth/auth.ts";
import { authenticateConnectorToken } from "../auth/oauth-auth.ts";
import type { ConnectorGrant, ConnectorResource } from "../auth/oauth-auth.ts";
import { FUNCTION_MAX_BODY_BYTES } from "../function-limits.ts";
import { errorFields } from "../log.ts";
import { spendHolderBudget } from "../rate-limit.ts";

const REALM = "inteligir";

const serveModern = async (
  request: Request,
  body: JsonBody,
  server: McpServer,
): Promise<Response> => {
  const reported: Error[] = [];

  const entry = createMcpHandler(() => server, {
    legacy: "reject",
    onerror: (error) => {
      reported.push(error);
    },
  });

  const response = await entry.fetch(request, { parsedBody: body });

  if (response.status >= 500) {
    console.error({
      event: "connector-request-failed",
      status: response.status,
      errors: reported.map(errorFields),
    });
  }

  return response;
};

const serveLegacy = async (
  request: Request,
  body: JsonBody,
  server: McpServer,
): Promise<Response> => {
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    sessionIdGenerator: undefined,
  });

  await server.connect(transport);

  try {
    return await transport.handleRequest(request, { parsedBody: body });
  } finally {
    await server.close();
  }
};

const jsonRpcError = (
  status: number,
  message: string,
  {
    code = -32_000,
    headers = {},
  }: { code?: number; headers?: Readonly<Record<string, string>> } = {},
) =>
  Response.json(
    { error: { code, message }, id: null, jsonrpc: "2.0" },
    { headers: { "cache-control": "no-store", ...headers }, status },
  );

const quotable = (text: string) => text.replaceAll(/[^\u0020-\u007E]|["\\]/gu, "");

interface Refusal {
  readonly error: "invalid_dpop_proof" | "invalid_token";
  readonly message: string;
  readonly scheme: "Bearer" | "DPoP";
}

const unauthorized = (resource: ConnectorResource, message: string, refusal: Refusal | null) => {
  const error =
    refusal === null
      ? []
      : [`error="${refusal.error}"`, `error_description="${quotable(refusal.message)}"`];

  const challenge =
    refusal?.scheme === "DPoP"
      ? `DPoP ${[`algs="${DPOP_SIGNING_ALGORITHMS.join(" ")}"`, ...error].join(", ")}`
      : `Bearer ${[
          `realm="${REALM}"`,
          `resource_metadata="${resource.metadataUrl}"`,
          `scope="${resource.scopes.join(" ")}"`,
          ...error,
        ].join(", ")}`;

  return jsonRpcError(401, message, { headers: { "www-authenticate": challenge } });
};

type Authenticated =
  | { readonly ok: true; readonly grant: ConnectorGrant }
  | ({ readonly ok: false } & Refusal);

const dpopRefusal = async (
  request: Request,
  resource: ConnectorResource,
  authorization: AccessTokenAuthorization,
  dpopKey: string | null,
) => {
  const { internalAdapter } = await getAuth().$context;

  try {
    await enforceDpopBinding({
      authorization,
      method: request.method,
      payload: dpopKey === null ? {} : { cnf: { jkt: dpopKey } },
      proofJwt: request.headers.get("dpop"),
      replayStore: createDpopReplayStore(internalAdapter),
      url: resource.url,
    });

    return null;
  } catch (error) {
    if (!isDpopBindingError(error)) {
      throw error;
    }

    return { error: error.code, message: error.message, scheme: "DPoP" } satisfies Refusal | null;
  }
};

const authenticate = async (
  request: Request,
  resource: ConnectorResource,
  authorization: AccessTokenAuthorization,
) => {
  const authenticated = await authenticateConnectorToken(authorization.token, resource);

  if (!authenticated.ok) {
    return {
      error: "invalid_token",
      message: authenticated.message,
      ok: false,
      scheme: authorization.scheme === "DPoP" ? "DPoP" : "Bearer",
    } satisfies Authenticated;
  }

  const refusal = await dpopRefusal(request, resource, authorization, authenticated.dpopKey);

  return (
    refusal === null ? { grant: authenticated.grant, ok: true } : { ok: false, ...refusal }
  ) satisfies Authenticated;
};

const jsonBodySchema = z.json();

type JsonBody = z.infer<typeof jsonBodySchema>;

type JsonRpcBody = { readonly body: JsonBody } | { readonly refusal: Response };

const readJsonRpcBody = async (request: Request): Promise<JsonRpcBody> => {
  try {
    const read = await readRequestBody(request, FUNCTION_MAX_BODY_BYTES);

    if (read.tooLarge) {
      return {
        refusal: jsonRpcError(
          413,
          `A request is ${String(FUNCTION_MAX_BODY_BYTES)} bytes at most.`,
        ),
      };
    }

    return { body: jsonBodySchema.parse(JSON.parse(read.text)) };
  } catch {
    return {
      refusal: jsonRpcError(400, "Parse error: Invalid JSON", { code: PARSE_ERROR }),
    };
  }
};

/**
 * One connector's door: MCP over HTTP, with no session, each request let in by its own access token
 * for `resource`. `serverFor` makes the server that answers it.
 */
export const connectorDoor =
  ({
    resource,
    serverFor,
  }: {
    resource: ConnectorResource;
    serverFor: (grant: ConnectorGrant) => Promise<McpServer>;
  }) =>
  async (request: Request): Promise<Response> => {
    const foreign = originValidationResponse(request, [new URL(APP_URL).hostname]);

    if (foreign !== undefined) {
      return foreign;
    }

    const authorization = parseAccessTokenAuthorization(request.headers.get("authorization"));

    if (authorization === undefined || authorization.scheme === "Unknown") {
      return unauthorized(
        resource,
        `Connect this ${resource.noun} in your assistant first: add ${resource.url} as a connector and sign in.`,
        null,
      );
    }

    const authenticated = await authenticate(request, resource, authorization);

    if (!authenticated.ok) {
      return unauthorized(resource, authenticated.message, authenticated);
    }

    if (request.method !== "POST") {
      return jsonRpcError(405, "Send each request with POST: this connector holds no session.", {
        headers: { allow: "POST" },
      });
    }

    const { grant } = authenticated;
    const spent = await spendHolderBudget("connectorCall", grant.grantId);

    if (spent.kind === "refused") {
      return jsonRpcError(429, "Too many requests. Try again in a minute.", {
        headers: { "retry-after": String(spent.retryAfterSeconds) },
      });
    }

    if (!isJsonContentType(request.headers.get("content-type"))) {
      return jsonRpcError(415, "Unsupported Media Type: Content-Type must be application/json");
    }

    const read = await readJsonRpcBody(request);

    if ("refusal" in read) {
      return read.refusal;
    }

    const { body } = read;

    if (Array.isArray(body)) {
      return jsonRpcError(400, "Send one JSON-RPC message a request.", { code: INVALID_REQUEST });
    }

    const server = await serverFor(grant);

    return (await isLegacyRequest(request, body))
      ? await serveLegacy(request, body, server)
      : await serveModern(request, body, server);
  };
