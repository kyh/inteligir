import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";

import { deliverEmail, emailModeOf, emailModeWarning } from "./send-email.ts";
import { composeSignInCodeEmail } from "./sign-in-code-email.ts";

const UNSET = { EMAIL_FROM: undefined, EMAIL_MODE: undefined, RESEND_API_KEY: undefined };
const SENDER = "inteligir <hello@custom-domain.example>";

afterEach(() => {
  mock.restoreAll();
});

describe("the mail mode", () => {
  it("logs outside production and sends nothing in it, when nothing names one", () => {
    assert.deepStrictEqual(emailModeOf(UNSET, false), { kind: "log" });
    assert.deepStrictEqual(emailModeOf(UNSET, true), { kind: "off" });
  });

  it("sends through Resend from the sender the deployment names", () => {
    assert.deepStrictEqual(
      emailModeOf({ EMAIL_FROM: SENDER, EMAIL_MODE: "resend", RESEND_API_KEY: "re_test" }, true),
      { apiKey: "re_test", from: SENDER, kind: "resend" },
    );
  });

  it("warns whoever runs a deployment that cannot mail, or that logs live links", () => {
    assert.match(emailModeWarning({ kind: "off" }, true) ?? "", /EMAIL_FROM/u);
    assert.match(emailModeWarning({ kind: "log" }, true) ?? "", /sign-in codes/u);
    assert.strictEqual(emailModeWarning({ kind: "log" }, false), null);
  });
});

describe("a sign-in code's mail", () => {
  it("carries its code in the subject, the text and the markup, to the address asked for", () => {
    const message = composeSignInCodeEmail("user@example.com", "123456");
    assert.strictEqual(message.to, "user@example.com");
    assert.strictEqual(message.subject, "123456 is your inteligir sign-in code");
    assert.ok(message.text.includes("123456"));
    assert.ok(message.html.includes("123456"));
  });

  it("goes nowhere and logs no address with mail off", async () => {
    const warn = mock.method(console, "warn");

    assert.strictEqual(
      await deliverEmail(composeSignInCodeEmail("user@example.com", "123456"), { kind: "off" }),
      "off",
    );
    assert.ok(
      !JSON.stringify(warn.mock.calls.map((call) => call.arguments)).includes("user@example.com"),
    );
  });
});
