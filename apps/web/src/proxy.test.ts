import {
  getRedirectUrl,
  unstable_doesMiddlewareMatch,
  unstable_getResponseFromNextConfig,
} from "next/experimental/testing/server.js";
import { NextRequest } from "next/server.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nextConfig } from "../next.config.ts";
import { SITE_POLICY } from "./lib/document-policy.ts";
import { config, proxy } from "./proxy.ts";

const ORIGIN = "http://localhost:5174";
const SIGNED_IN = { cookie: "better-auth.session_token=token.signature" };

const sees = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig, url });

const asked = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`${ORIGIN}${path}`, { headers }));

describe("which requests the proxy sees", () => {
  for (const path of ["/", "/sign-in", "/connect", "/share"]) {
    it(`${path}, a page`, () => {
      assert.strictEqual(sees(path), true);
    });
  }

  for (const path of [
    "/manifest.webmanifest",
    "/mcp",
    "/v1/rpc/status",
    "/v1/vault/save",
    "/api/auth/oauth2/token",
  ]) {
    it(`not ${path}, which answers for itself`, () => {
      assert.strictEqual(sees(path), false);
    });
  }
});

describe("a page", () => {
  it("sends the owner to sign in where there is no session cookie", () => {
    assert.strictEqual(getRedirectUrl(asked("/")), `${ORIGIN}/sign-in`);
    assert.strictEqual(getRedirectUrl(asked("/", SIGNED_IN)), null);
    assert.strictEqual(getRedirectUrl(asked("/sign-in")), null);
  });

  it("renders under a nonce of its own each request", () => {
    const [first, second] = [asked("/sign-in"), asked("/sign-in")].map((response) =>
      response.headers.get("content-security-policy"),
    );

    assert.match(first ?? "", /'nonce-[^']+'/u);
    assert.notStrictEqual(first, second);
  });
});

it("every response has the site's policy, stays out of frames and out of search", async () => {
  const { headers } = await unstable_getResponseFromNextConfig({ nextConfig, url: `${ORIGIN}/no` });

  assert.strictEqual(headers.get("content-security-policy"), SITE_POLICY);
  assert.strictEqual(headers.get("x-frame-options"), "DENY");
  assert.strictEqual(headers.get("x-robots-tag"), "noindex, nofollow");
});
