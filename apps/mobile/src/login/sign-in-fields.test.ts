import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formReady, returnOf } from "./sign-in-fields.ts";

const FILLED = { email: "ada@example.com", inviteCode: "INVITE", name: "Ada" };

describe("the sign-in form's fields", () => {
  it("asks for a code from the email alone", () => {
    assert.deepStrictEqual(returnOf("sign-in", "email"), { kind: "send" });
  });

  it("moves Return through name, email and invite code, and asks for a code from the invite", () => {
    assert.deepStrictEqual(returnOf("sign-up", "name"), { field: "email", kind: "next" });
    assert.deepStrictEqual(returnOf("sign-up", "email"), { field: "inviteCode", kind: "next" });
    assert.deepStrictEqual(returnOf("sign-up", "inviteCode"), { kind: "send" });
  });

  it("is ready once the door's own fields are filled, spaces alone filling none", () => {
    assert.strictEqual(formReady("sign-in", { ...FILLED, inviteCode: "", name: "" }), true);
    assert.strictEqual(formReady("sign-in", { ...FILLED, email: "  " }), false);
    assert.strictEqual(formReady("sign-up", FILLED), true);
    assert.strictEqual(formReady("sign-up", { ...FILLED, inviteCode: " " }), false);
    assert.strictEqual(formReady("sign-up", { ...FILLED, name: "" }), false);
  });
});
