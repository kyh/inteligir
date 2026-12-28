import { getSessionCookie } from "better-auth/cookies";
import { NextResponse } from "next/server.js";
import type { NextRequest } from "next/server.js";

import { COMMAND_DEVICE_PATH } from "@repo/contract/command-sign-in";
import { CONNECTOR_CONSENT_PATH } from "@repo/contract/connector";
import { VAULT_PAGE_PATH, WORKSPACE_PAGE_PATH } from "@repo/contract/workspace-page";
import { liveSocketOrigin } from "@repo/service/live/live-notices";

import { prefersMarkdown } from "#/lib/content-negotiation.ts";
import { workspacePolicy, mintNonce } from "#/lib/document-policy.ts";
import { signInHref } from "#/lib/next-path.ts";

const NONCE_DOCUMENTS: ReadonlySet<string> = new Set([
  WORKSPACE_PAGE_PATH,
  `${WORKSPACE_PAGE_PATH}/settings`,
  VAULT_PAGE_PATH,
  "/app/sign-in",
  "/app/sign-up",
  CONNECTOR_CONSENT_PATH,
  COMMAND_DEVICE_PATH,
]);

const SIGNED_IN_ONLY = (pathname: string) =>
  pathname === WORKSPACE_PAGE_PATH ||
  pathname === VAULT_PAGE_PATH ||
  pathname.startsWith(`${WORKSPACE_PAGE_PATH}/`);

const MARKDOWN_ROUTE = "/api/markdown";

/**
 * A signed-in page asked for with no session cookie goes to sign in and back before anything
 * renders. The cookie alone, with no read of its session: that would spend a database read on
 * every such document, and a cookie whose session ended is the page's to find. A document rendered
 * per request gets this request's nonce, which Next reads off the request's policy and writes on
 * every script of its own. Markdown is negotiated here because a server component renders HTML
 * whatever was asked.
 */
export const proxy = (request: NextRequest) => {
  const { nextUrl } = request;

  if (NONCE_DOCUMENTS.has(nextUrl.pathname)) {
    if (SIGNED_IN_ONLY(nextUrl.pathname) && getSessionCookie(request) === null) {
      return NextResponse.redirect(new URL(signInHref(nextUrl), nextUrl), 307);
    }

    const nonce = mintNonce();
    const policy = workspacePolicy(nextUrl, nonce, liveSocketOrigin());
    const headers = new Headers(request.headers);
    headers.set("content-security-policy", policy);
    headers.set("x-nonce", nonce);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set("content-security-policy", policy);

    return response;
  }

  if (prefersMarkdown(request.headers.get("accept"))) {
    return NextResponse.rewrite(
      new URL(`${MARKDOWN_ROUTE}${nextUrl.pathname === "/" ? "" : nextUrl.pathname}`, nextUrl),
    );
  }

  const response = NextResponse.next();
  response.headers.append("vary", "Accept");

  return response;
};

/**
 * The markdown row runs only for an Accept naming markdown, so a browser's page never pays for the
 * proxy; it leaves out every route that answers for itself and every file. Case-insensitivity is
 * spelled per character: Next and Vercel compile `has` to regexes with no shared inline flag.
 */
export const config = {
  matcher: [
    "/workspace",
    "/workspace/settings",
    "/vault",
    "/app/sign-in",
    "/app/sign-up",
    "/connect/authorize",
    "/connect/device",
    {
      has: [{ key: "accept", type: "header", value: ".*[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn].*" }],
      source:
        "/((?!api/|v1/|eve/|mcp$|vault/mcp$|connect/|\\.well-known/|_next/|_vercel/|favicon/|og/|og\\.jpg$|licenses|robots\\.txt$|sitemap\\.xml$|llms\\.txt$).*)",
    },
  ],
};
