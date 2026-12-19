import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WORKSPACE_PAGE_PATH } from "@repo/contract/workspace-page";

import { authPageHref, authPageReturn, internalNextPath, signedInLanding } from "./next-path.ts";

const SIGNED_CONNECT = { client_id: "c1", exp: "1700000600", scope: "workspace:read", sig: "s1" };

describe("the sign-in return path", () => {
  it("carries a same-document path's query through unchanged", () => {
    const href = `/workspace?file=${encodeURIComponent("it_1")}&name=Work+laptop`;

    const returned = internalNextPath(href);
    assert.strictEqual(returned, href);

    const search = new URLSearchParams(new URL(returned ?? "", "http://x.test").search);
    assert.strictEqual(search.get("file"), "it_1");
    assert.strictEqual(search.get("name"), "Work laptop");
  });

  it("keeps a fragment, which is part of where someone was", () => {
    assert.strictEqual(
      internalNextPath("/workspace/settings?tab=all#account"),
      "/workspace/settings?tab=all#account",
    );
  });

  it("refuses everything that leaves this origin", () => {
    for (const value of [
      undefined,
      "",
      "https://evil.example/steal",
      "//evil.example/steal",
      "/\\evil.example/steal",
      "/.//evil.example/steal",
      "/..//evil.example/steal",
      "/%2e//evil.example/steal",
      "/./\\evil.example/steal",
      "http:/evil.example",
      // oxlint-disable-next-line eslint/no-script-url -- the hostile href this asserts is rejected
      "javascript:alert(1)",
      "workspace/settings",
    ]) {
      assert.strictEqual(internalNextPath(value), null, String(value));
    }
  });

  for (const stranger of [
    "//evil.example/steal",
    "/\\evil.example/steal",
    "/.//evil.example/steal",
  ]) {
    it(`is no way back an account page links on, for ${stranger}`, () => {
      assert.deepStrictEqual(authPageReturn({ next: stranger }), { kind: "next", next: undefined });
    });
  }
});

describe("an assistant's connect through sign-in", () => {
  it("is held whole when the page carries Better Auth's signed query", () => {
    assert.deepStrictEqual(authPageReturn(SIGNED_CONNECT), {
      kind: "connect",
      oauthQuery: new URLSearchParams(SIGNED_CONNECT).toString(),
    });
  });

  it("outranks a next beside it", () => {
    assert.strictEqual(authPageReturn({ ...SIGNED_CONNECT, next: "/workspace" }).kind, "connect");
  });
});

describe("where a sign-in or a sign-up lands", () => {
  it("follows a way back that stays on this origin", () => {
    const consent = "/connect/authorize?client_id=claude#top";
    assert.strictEqual(signedInLanding({ kind: "next", next: consent }), consent);
  });

  it("lands in the workspace with no way back, or one that leaves this origin", () => {
    assert.strictEqual(signedInLanding(authPageReturn({})), WORKSPACE_PAGE_PATH);
    assert.strictEqual(
      signedInLanding({ kind: "next", next: "//evil.example/steal" }),
      WORKSPACE_PAGE_PATH,
    );
  });

  it("lands in the workspace when a connect's hand-off never came", () => {
    assert.strictEqual(signedInLanding(authPageReturn(SIGNED_CONNECT)), WORKSPACE_PAGE_PATH);
  });
});

describe("a link between account pages", () => {
  it("carries the way back whole, or none", () => {
    const way = "/connect/authorize?client_id=c1&state=s1";
    const href = authPageHref("/app/sign-up", { kind: "next", next: way });
    assert.strictEqual(new URL(href, "http://x.test").searchParams.get("next"), way);
    assert.strictEqual(authPageHref("/app/sign-up", authPageReturn({})), "/app/sign-up");
  });

  it("carries a connect's signed query unchanged, so its signature still verifies", () => {
    const back = authPageReturn(SIGNED_CONNECT);
    const href = new URL(authPageHref("/app/sign-up", back), "http://x.test");
    assert.strictEqual(href.pathname, "/app/sign-up");
    assert.deepStrictEqual(authPageReturn(Object.fromEntries(href.searchParams)), back);
  });
});
