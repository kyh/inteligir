import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { claudeFailureOf, opensOnClaude } from "./claude-sign-in.ts";

describe("opensOnClaude", () => {
  it("opens on Claude when Claude's dialog sent the person and the app can sign them in", () => {
    assert.equal(opensOnClaude({ client_id: "abc", idp_hint: "claude", sig: "x" }, true), true);
  });

  it("opens on every way in otherwise", () => {
    assert.equal(opensOnClaude({ idp_hint: "claude" }, false), false);
    assert.equal(opensOnClaude({ client_id: "abc" }, true), false);
    assert.equal(opensOnClaude({ idp_hint: "google" }, true), false);
    assert.equal(opensOnClaude({ idp_hint: ["claude", "claude"] }, true), false);
  });
});

describe("claudeFailureOf", () => {
  it("says nothing until a Claude sign-in comes back with an error", () => {
    assert.equal(claudeFailureOf({ idp_hint: "claude" }), null);
  });

  it("sends someone with no account to an invite, since Claude signs in existing accounts only", () => {
    assert.match(claudeFailureOf({ error: "signup_disabled" }) ?? "", /invite code/u);
  });

  it("never claims the person declined, since access_denied also means they couldn't approve", () => {
    assert.match(claudeFailureOf({ error: "access_denied" }) ?? "", /didn't sign you in/u);
    assert.match(claudeFailureOf({ error: "issuer_mismatch" }) ?? "", /didn't finish/u);
  });
});
