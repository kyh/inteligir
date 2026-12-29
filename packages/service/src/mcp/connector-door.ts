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

import { APP_URL } from "../auth/app-url.ts";
import { getAuth } from "../auth/auth.ts";
import { spendAccessKey } from "../vault/access-keys.ts";
import { authenticateConnectorToken, CONNECTOR } from "../auth/connector-token.ts";
import { errorFields } from "../log.ts";
import { REQUEST_MAX_BYTES } from "../request-limit.ts";

const REALM = "inteligir";

const serveModern = async (request: Request, body: JsonBody, server: McpServer) => {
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

const serveLegacy = async (request: Request, body: JsonBody, server: McpServer) => {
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

const unauthorized = (message: string, refusal: Refusal | null) => {
  const error =
    refusal === null
      ? []
      : [`error="${refusal.error}"`, `error_description="${quotable(refusal.message)}"`];

  const challenge =
    refusal?.scheme === "DPoP"
      ? `DPoP ${[`algs="${DPOP_SIGNING_ALGORITHMS.join(" ")}"`, ...error].join(", ")}`
      : `Bearer ${[
          `realm="${REALM}"`,
          `resource_metadata="${CONNECTOR.metadataUrl}"`,
          `scope="${CONNECTOR.scopes.join(" ")}"`,
          ...error,
        ].join(", ")}`;

  return jsonRpcError(401, message, { headers: { "www-authenticate": challenge } });
};

/** Whose vault a request is let into, and whether it may change it. */
export interface Admitted {
  readonly canChange: boolean;
  readonly userId: string;
}

type Authenticated = ({ readonly ok: true } & Admitted) | ({ readonly ok: false } & Refusal);

const dpopRefusal = async (
  request: Request,
  authorization: AccessTokenAuthorization,
  dpopKey: string | null,
) => {
  const auth = await getAuth();
  const { internalAdapter } = await auth.$context;

  try {
    await enforceDpopBinding({
      authorization,
      method: request.method,
      payload: dpopKey === null ? {} : { cnf: { jkt: dpopKey } },
      proofJwt: request.headers.get("dpop"),
      replayStore: createDpopReplayStore(internalAdapter),
      url: CONNECTOR.url,
    });

    return null;
  } catch (error) {
    if (!isDpopBindingError(error)) {
      throw error;
    }

    return { error: error.code, message: error.message, scheme: "DPoP" } satisfies Refusal | null;
  }
};

const authenticate = async (request: Request, authorization: AccessTokenAuthorization) => {
  const keyHolder = await spendAccessKey("vault", authorization.token);

  if (keyHolder !== null) {
    return { canChange: true, ok: true, userId: keyHolder.userId } satisfies Authenticated;
  }

  const authenticated = await authenticateConnectorToken(authorization.token);

  if (!authenticated.ok) {
    return {
      error: "invalid_token",
      message: authenticated.message,
      ok: false,
      scheme: authorization.scheme === "DPoP" ? "DPoP" : "Bearer",
    } satisfies Authenticated;
  }

  const refusal = await dpopRefusal(request, authorization, authenticated.dpopKey);

  if (refusal !== null) {
    return { ok: false, ...refusal } satisfies Authenticated;
  }

  const { canChange, userId } = authenticated;

  return { canChange, ok: true, userId } satisfies Authenticated;
};

const jsonBodySchema = z.json();

type JsonBody = z.infer<typeof jsonBodySchema>;

type JsonRpcBody = { readonly body: JsonBody } | { readonly refusal: Response };

const readJsonRpcBody = async (request: Request) => {
  try {
    const read = await readRequestBody(request, REQUEST_MAX_BYTES);

    if (read.tooLarge) {
      return {
        refusal: jsonRpcError(413, `A request is ${String(REQUEST_MAX_BYTES)} bytes at most.`),
      } satisfies JsonRpcBody;
    }

    return { body: jsonBodySchema.parse(JSON.parse(read.text)) } satisfies JsonRpcBody;
  } catch {
    return {
      refusal: jsonRpcError(400, "Parse error: Invalid JSON", { code: PARSE_ERROR }),
    } satisfies JsonRpcBody;
  }
};

/**
 * The connector's door: MCP over HTTP, with no session, each request let in by its own access token
 * or key. `serverFor` makes the server that answers it.
 */
export const connectorDoor =
  (serverFor: (admitted: Admitted) => Promise<McpServer>) => async (request: Request) => {
    const foreign = originValidationResponse(request, [new URL(APP_URL).hostname]);

    if (foreign !== undefined) {
      return foreign;
    }

    const authorization = parseAccessTokenAuthorization(request.headers.get("authorization"));

    if (authorization === undefined || authorization.scheme === "Unknown") {
      return unauthorized(
        `Connect this vault in your assistant first: add ${CONNECTOR.url} as a connector and sign in.`,
        null,
      );
    }

    const authenticated = await authenticate(request, authorization);

    if (!authenticated.ok) {
      return unauthorized(authenticated.message, authenticated);
    }

    if (request.method !== "POST") {
      return jsonRpcError(405, "Send each request with POST: this connector holds no session.", {
        headers: { allow: "POST" },
      });
    }

    if (!isJsonContentType(request.headers.get("content-type"))) {
      return jsonRpcError(415, "Unsupported Media Type: Content-Type must be application/json");
    }

    const read: JsonRpcBody = await readJsonRpcBody(request);

    if ("refusal" in read) {
      return read.refusal;
    }

    const { body } = read;

    if (Array.isArray(body)) {
      return jsonRpcError(400, "Send one JSON-RPC message a request.", { code: INVALID_REQUEST });
    }

    const server = await serverFor(authenticated);

    return (await isLegacyRequest(request, body))
      ? await serveLegacy(request, body, server)
      : await serveModern(request, body, server);
  };
