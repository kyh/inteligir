import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";

import { mintNonce, pagePolicy, SITE_POLICY } from "./document-policy.ts";
import { noFlashThemeScript } from "./no-flash-theme.ts";

const directiveOf = (policy: string, name: string) =>
  policy.split("; ").find((directive) => directive.startsWith(`${name} `));

describe("the policy of a page", () => {
  it("runs this request's nonce and the theme script alone inline", () => {
    const theme = createHash("sha256").update(noFlashThemeScript).digest("base64");

    assert.strictEqual(
      directiveOf(pagePolicy("abc"), "script-src"),
      `script-src 'self' 'nonce-abc' 'sha256-${theme}'`,
    );
  });

  it("mints a fresh nonce each request", () => {
    assert.notStrictEqual(mintNonce(), mintNonce());
    assert.strictEqual(atob(mintNonce()).length, 16);
  });

  for (const [name, policy] of [
    ["a page's", pagePolicy("n")],
    ["everything else's", SITE_POLICY],
  ] as const) {
    it(`${name} talks to this origin alone and is never framed`, () => {
      assert.strictEqual(directiveOf(policy, "default-src"), "default-src 'self'");
      assert.strictEqual(directiveOf(policy, "connect-src"), undefined);
      assert.strictEqual(directiveOf(policy, "frame-ancestors"), "frame-ancestors 'none'");
      assert.doesNotMatch(policy, /'unsafe-eval'/u);
    });
  }
});
