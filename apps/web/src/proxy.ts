import { getSessionCookie } from "better-auth/cookies";
import { NextResponse } from "next/server.js";
import type { NextRequest } from "next/server.js";

import { SIGN_IN_PATH, VAULT_PAGE_PATH } from "@repo/contract/paths";

import { mintNonce, pagePolicy } from "#/lib/document-policy.ts";

/**
 * Gives each page this request's nonce, which Next reads off the request's policy and writes on
 * every script of its own. The owner's page with no session cookie goes to sign in before anything
 * renders; a cookie whose session ended is the page's to find.
 */
export const proxy = (request: NextRequest) => {
  const { nextUrl } = request;

  if (nextUrl.pathname === VAULT_PAGE_PATH && getSessionCookie(request) === null) {
    return NextResponse.redirect(new URL(SIGN_IN_PATH, nextUrl), 307);
  }

  const policy = pagePolicy(mintNonce());
  const headers = new Headers(request.headers);
  headers.set("content-security-policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("content-security-policy", policy);

  return response;
};

export const config = { matcher: ["/", "/sign-in", "/connect", "/share"] };
