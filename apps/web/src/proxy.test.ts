import {
  getRedirectUrl,
  getRewrittenUrl,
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
const MARKDOWN = { accept: "text/markdown" };
const SIGNED_IN = { cookie: "better-auth.session_token=token.signature" };

const NONCE_DOCUMENTS = [
  "/workspace",
  "/workspace/settings",
  "/vault",
  "/app/sign-in",
  "/app/sign-up",
  "/connect/authorize",
];

const sees = (url: string, headers: Record<string, string> = {}) =>
  unstable_doesMiddlewareMatch({ config, headers, nextConfig, url });

const asked = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`${ORIGIN}${path}`, { headers }));

const forwarded = (response: Response, name: string) =>
  response.headers.get(`x-middleware-request-${name}`);

const configured = async (path: string) =>
  await unstable_getResponseFromNextConfig({ nextConfig, url: `${ORIGIN}${path}` });

const policyAt = async (path: string) => {
  const response = await configured(path);

  return response.headers;
};

describe("which requests the proxy sees", () => {
  for (const path of NONCE_DOCUMENTS) {
    it(`${path}, rendered per request`, () => {
      assert.strictEqual(sees(path), true);
    });
  }

  for (const path of ["/", "/privacy", "/workspace/nope", "/app/nope", "/app"]) {
    it(`not ${path} asked for as a page, which is prerendered or no page at all`, () => {
      assert.strictEqual(sees(path), false);
    });
  }

  for (const path of ["/", "/privacy", "/no-such-page"]) {
    it(`${path} asked for as markdown`, () => {
      assert.strictEqual(sees(path, MARKDOWN), true);
    });
  }

  for (const path of [
    "/api/health",
    "/v1/rpc/account/devices/list",
    "/mcp",
    "/vault/mcp",
    "/llms.txt",
    "/licenses.md",
    "/og.jpg",
    "/favicon/favicon.svg",
    "/_next/static/chunk.js",
  ]) {
    it(`not ${path}, which answers for itself, even asked for as markdown`, () => {
      assert.strictEqual(sees(path, MARKDOWN), false);
    });
  }
});

describe("a signed-in page", () => {
  it("sends a visit with no session cookie to sign in and back", () => {
    const response = asked("/workspace/settings?from=mail");
    assert.strictEqual(response.status, 307);
    assert.strictEqual(
      getRedirectUrl(response),
      `${ORIGIN}/app/sign-in?next=${encodeURIComponent("/workspace/settings?from=mail")}`,
    );
  });

  it("renders for a session cookie under this request's nonce", () => {
    const response = asked("/workspace", SIGNED_IN);
    const nonce = forwarded(response, "x-nonce") ?? "";
    assert.notStrictEqual(nonce, "");
    assert.ok((response.headers.get("content-security-policy") ?? "").includes(`'nonce-${nonce}'`));
    assert.strictEqual(
      forwarded(response, "content-security-policy"),
      response.headers.get("content-security-policy"),
    );
  });
});

describe("an account page", () => {
  it("renders with no session under a nonce of its own each request", () => {
    const first = asked("/app/sign-in");
    const second = asked("/app/sign-in");
    assert.strictEqual(getRedirectUrl(first), null);
    assert.notStrictEqual(forwarded(first, "x-nonce"), forwarded(second, "x-nonce"));
  });
});

describe("a page asked for as markdown", () => {
  for (const [path, route] of [
    ["/", "/api/markdown"],
    ["/privacy", "/api/markdown/privacy"],
  ] as const) {
    it(`${path} answers from ${route}`, () => {
      assert.strictEqual(getRewrittenUrl(asked(path, MARKDOWN)), `${ORIGIN}${route}`);
    });
  }

  it("stays the page for a client that ranks HTML first", () => {
    const response = asked("/privacy", { accept: "text/html, text/markdown;q=0.5" });
    assert.strictEqual(getRewrittenUrl(response), null);
    assert.strictEqual(response.headers.get("vary"), "Accept");
  });

  it("stays HTML on a document rendered per request", () => {
    assert.strictEqual(getRewrittenUrl(asked("/app/sign-in", MARKDOWN)), null);
  });
});

describe("the site's headers", () => {
  it("give a page the prerendered policy and keep it out of frames", async () => {
    const headers = await policyAt("/privacy");
    assert.strictEqual(headers.get("content-security-policy"), SITE_POLICY);
    assert.strictEqual(headers.get("x-content-type-options"), "nosniff");
    assert.strictEqual(headers.get("x-robots-tag"), null);
  });

  it("turn off the camera, the microphone, the location and ad topics, which no page asks for", async () => {
    const headers = await policyAt("/workspace");
    assert.strictEqual(
      headers.get("permissions-policy"),
      "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    );
  });

  it("leave a workspace file to set its own", async () => {
    const headers = await policyAt("/v1/blobs/abc");
    assert.strictEqual(headers.get("content-security-policy"), null);
    assert.strictEqual(headers.get("permissions-policy"), null);
    assert.strictEqual(headers.get("x-content-type-options"), null);
  });

  for (const path of ["/workspace", "/workspace/settings"]) {
    it(`keep ${path} out of search and its address from other sites`, async () => {
      const headers = await policyAt(path);
      assert.strictEqual(headers.get("x-robots-tag"), "noindex, nofollow");
      assert.strictEqual(headers.get("referrer-policy"), "no-referrer");
    });
  }

  it("send bare /app on to the workspace", async () => {
    const response = await configured("/app");
    assert.strictEqual(response.status, 307);
    assert.strictEqual(getRedirectUrl(response), `${ORIGIN}/workspace`);
  });
});
