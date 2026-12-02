import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  deleteAccountRequestSchema,
  SIGN_IN_CODE_LENGTH,
  signUpCodeRequestSchema,
  signUpRequestSchema,
} from "./account-schema.ts";

describe("account deletion request", () => {
  it("asks for a code mailed to the account, and nothing else", () => {
    assert.deepStrictEqual(deleteAccountRequestSchema.parse({ code: " 123456 " }), {
      code: "123456",
    });
    assert.strictEqual(deleteAccountRequestSchema.validate({ code: "12345" }), false);
    assert.strictEqual(deleteAccountRequestSchema.validate({ code: "12345a" }), false);
    assert.strictEqual(
      deleteAccountRequestSchema.validate({ code: "123456", password: "x" }),
      false,
    );
  });
});

describe("invite sign-up request", () => {
  const SIGN_UP = {
    code: "123456",
    email: "owner@example.test",
    inviteCode: "INVITE-1",
    name: "Owner",
  };

  it("trims every field", () => {
    assert.deepStrictEqual(
      signUpRequestSchema.parse({
        code: " 123456 ",
        email: " owner@example.test ",
        inviteCode: " INVITE-1 ",
        name: " Owner ",
      }),
      SIGN_UP,
    );
  });

  it(`takes a code of ${String(SIGN_IN_CODE_LENGTH)} digits`, () => {
    for (const [code, accepted] of [
      ["1".repeat(SIGN_IN_CODE_LENGTH - 1), false],
      ["1".repeat(SIGN_IN_CODE_LENGTH), true],
      ["1".repeat(SIGN_IN_CODE_LENGTH + 1), false],
      ["12 456", false],
    ] as const) {
      assert.strictEqual(signUpRequestSchema.validate({ ...SIGN_UP, code }), accepted, code);
    }
  });

  it("asks for the code with the address and the invite alone", () => {
    assert.strictEqual(
      signUpCodeRequestSchema.validate({ email: SIGN_UP.email, inviteCode: SIGN_UP.inviteCode }),
      true,
    );
    assert.strictEqual(signUpCodeRequestSchema.validate({ ...SIGN_UP }), false);
  });

  it("refuses a blank name or address and a field it does not know", () => {
    assert.strictEqual(signUpRequestSchema.validate({ ...SIGN_UP, name: "  " }), false);
    assert.strictEqual(signUpRequestSchema.validate({ ...SIGN_UP, email: "" }), false);
    assert.strictEqual(signUpRequestSchema.validate({ ...SIGN_UP, rememberMe: true }), false);
  });
});
