import { createHash } from "node:crypto";

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { noFlashThemeScript } from "#/workspace/no-flash-theme.ts";

import { workspacePolicy, mintNonce, SITE_POLICY } from "./document-policy.ts";

const SITE = new URL("https://www.inteligir.com/workspace");

const directiveOf = (policy: string, name: string) =>
  policy.split("; ").find((directive) => directive.startsWith(`${name} `));

const THEME_HASH = `'sha256-${createHash("sha256").update(noFlashThemeScript).digest("base64")}'`;

describe("the policy of a document rendered per request", () => {
  it("runs this request's nonce and the theme script alone inline", () => {
    assert.strictEqual(
      directiveOf(workspacePolicy(SITE, "abc"), "script-src"),
      `script-src 'self' 'nonce-abc' ${THEME_HASH}`,
    );
  });

  it("runs a worker only from the site's own scripts, as an import reads its file", () => {
    assert.strictEqual(directiveOf(workspacePolicy(SITE, "n"), "worker-src"), "worker-src 'self'");
  });

  it("frames the workspace's own files on this origin, and nothing else", () => {
    assert.strictEqual(
      directiveOf(workspacePolicy(SITE, "n"), "frame-src"),
      "frame-src https://www.inteligir.com/v1/blobs/",
    );
    assert.strictEqual(
      directiveOf(workspacePolicy(new URL("http://localhost:5174/workspace"), "n"), "frame-src"),
      "frame-src http://localhost:5174/v1/blobs/",
    );
  });

  it("calls this origin, the file store's uploads and the Mac app's command channel alone", () => {
    assert.strictEqual(
      directiveOf(workspacePolicy(SITE, "n"), "connect-src"),
      "connect-src 'self' https://vercel.com/api/blob/ ipc:",
    );
    assert.strictEqual(
      directiveOf(workspacePolicy(new URL("http://localhost:5174/workspace"), "n"), "connect-src"),
      "connect-src 'self' https://vercel.com/api/blob/ ipc:",
    );
  });

  it("also calls the change-notice socket when the deployment has one", () => {
    assert.strictEqual(
      directiveOf(workspacePolicy(SITE, "n", "wss://abc.supabase.co"), "connect-src"),
      "connect-src 'self' https://vercel.com/api/blob/ ipc: wss://abc.supabase.co",
    );
  });

  it("mints a fresh nonce each request", () => {
    assert.notStrictEqual(mintNonce(), mintNonce());
    assert.strictEqual(atob(mintNonce()).length, 16);
  });
});

describe("the policy of a prerendered page", () => {
  it("runs its inline scripts, which a page built once cannot nonce", () => {
    assert.strictEqual(directiveOf(SITE_POLICY, "script-src"), "script-src 'self' 'unsafe-inline'");
  });

  it("embeds nothing, and calls this origin, the file store's uploads and the Mac app's command channel alone", () => {
    assert.strictEqual(directiveOf(SITE_POLICY, "object-src"), "object-src 'none'");
    assert.strictEqual(
      directiveOf(SITE_POLICY, "connect-src"),
      "connect-src 'self' https://vercel.com/api/blob/ ipc:",
    );
  });
});

describe("both policies", () => {
  for (const [_document, policy] of [
    ["per request", workspacePolicy(SITE, "n")],
    ["prerendered", SITE_POLICY],
  ] as const) {
    it(`${_document}, draw an file from this origin and the bytes the page holds, and are never framed`, () => {
      assert.strictEqual(directiveOf(policy, "default-src"), "default-src 'self'");
      assert.strictEqual(directiveOf(policy, "img-src"), "img-src 'self' data: blob:");
      assert.strictEqual(directiveOf(policy, "media-src"), "media-src 'self' blob:");
      assert.strictEqual(directiveOf(policy, "font-src"), "font-src 'self' data:");
      assert.strictEqual(directiveOf(policy, "frame-ancestors"), "frame-ancestors 'none'");
      assert.doesNotMatch(directiveOf(policy, "script-src") ?? "", /'unsafe-eval'/u);
    });
  }
});
