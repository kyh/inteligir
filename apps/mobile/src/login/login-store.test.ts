import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fakePhoneAuth } from "../test-support/fake-phone-auth.test-utils.ts";
import type { FakePhoneAuth } from "../test-support/fake-phone-auth.test-utils.ts";
import { createLoginStore } from "./login-store.ts";

const REQUEST = { code: "123456", email: "ada@example.com" };
const NEW_ACCOUNT = { ...REQUEST, inviteCode: "INVITE-1", name: "Ada" };

const storeOver = (fake: FakePhoneAuth, opens = true) => {
  let opened = 0;

  const store = createLoginStore({
    auth: fake.auth,
    signedIn: async () => {
      if (!opens) {
        throw new Error("The library on this iPhone couldn't be opened.");
      }

      opened += 1;
      await Promise.resolve();
    },
  });

  return { opened: () => opened, store };
};

describe("the phone's sign-in", () => {
  it("is one sign-in however often it is tapped while it runs", async () => {
    const fake = fakePhoneAuth();
    const { opened, store } = storeOver(fake);
    const first = store.login(REQUEST);
    assert.deepStrictEqual(store.get(), { kind: "signing-in" });
    await store.login(REQUEST);
    await first;

    assert.deepStrictEqual(fake.calls, ["signIn"]);
    assert.strictEqual(opened(), 1);
    assert.deepStrictEqual(store.get(), { kind: "idle" });
  });

  for (const [answer, said] of [
    [
      { code: "INVALID_OTP", kind: "refused", message: "Invalid OTP", status: 400 } as const,
      "That code didn't work. Check it, or send a new one.",
    ],
    [
      { code: "OTP_EXPIRED", kind: "refused", message: "OTP expired", status: 400 } as const,
      "That code has expired. Send a new one.",
    ],
    [
      { code: null, kind: "refused", message: "Too many requests.", status: 429 } as const,
      "Too many requests.",
    ],
    [
      { code: null, kind: "refused", message: "internal error", status: 500 } as const,
      "That didn't work. Check your connection and try again.",
    ],
    [{ kind: "unreachable" } as const, "That didn't work. Check your connection and try again."],
  ] as const) {
    it(`says ${JSON.stringify(answer)} as ${said}, and opens nothing`, async () => {
      const fake = fakePhoneAuth();
      const { opened, store } = storeOver(fake);
      fake.answer(answer);
      await store.login(REQUEST);
      assert.deepStrictEqual(store.get(), { kind: "failed", message: said });
      assert.strictEqual(opened(), 0);
    });
  }

  it("says a request the cloud would refuse in its own words, and sends nothing", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake);

    for (const [request, said] of [
      [{ ...REQUEST, code: "12345" }, "Enter the 6-digit code from the email."],
      [{ ...REQUEST, code: "12345a" }, "Enter the 6-digit code from the email."],
      [{ ...REQUEST, email: "ada@" }, "Check your email address."],
    ] as const) {
      await store.login(request);
      assert.deepStrictEqual(store.get(), { kind: "failed", message: said });
    }

    assert.strictEqual(await store.sendSignInCode("ada@"), false);
    assert.deepStrictEqual(store.get(), { kind: "failed", message: "Check your email address." });
    assert.deepStrictEqual(fake.calls, []);
  });

  it("signs out again when the Keychain kept no session, so none is held that cannot be used", async () => {
    const fake = fakePhoneAuth();
    fake.keepNothing();
    const { opened, store } = storeOver(fake);
    await store.login(REQUEST);
    assert.deepStrictEqual(store.get(), {
      kind: "failed",
      message: "This iPhone couldn't keep your sign-in.",
    });
    assert.deepStrictEqual(fake.calls, ["signIn", "signOut"]);
    assert.strictEqual(opened(), 0);
  });

  it("signs out again when the library does not open under it", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake, false);
    await store.login(REQUEST);
    assert.deepStrictEqual(store.get(), {
      kind: "failed",
      message: "The library on this iPhone couldn't be opened.",
    });
    assert.deepStrictEqual(fake.calls, ["signIn", "signOut"]);
    assert.strictEqual(fake.held(), null);
  });
});

describe("the phone's sign-in code", () => {
  it("is asked once for the email, and says it went", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake);
    const asked = store.sendSignInCode(" ada@example.com ");
    assert.deepStrictEqual(store.get(), { kind: "signing-in" });
    assert.strictEqual(await store.sendSignInCode("ada@example.com"), false);
    assert.strictEqual(await asked, true);
    assert.deepStrictEqual(fake.calls, ["sendSignInCode"]);
    assert.deepStrictEqual(store.get(), { kind: "idle" });
  });

  it("is refused at sign-up in the gate's own sentence", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake);
    fake.answer({
      code: null,
      kind: "refused",
      message: "That invite code doesn't work.",
      status: 403,
    });
    assert.strictEqual(
      await store.sendSignUpCode({ email: "ada@example.com", inviteCode: "INVITE-1" }),
      false,
    );
    assert.deepStrictEqual(store.get(), {
      kind: "failed",
      message: "That invite code doesn't work.",
    });
    assert.deepStrictEqual(fake.calls, ["sendSignUpCode"]);
  });
});

describe("the phone's sign-up", () => {
  it("makes the account through the invite gate and opens its library", async () => {
    const fake = fakePhoneAuth();
    const { opened, store } = storeOver(fake);
    await store.signUp(NEW_ACCOUNT);
    assert.deepStrictEqual(fake.calls, ["signUp"]);
    assert.strictEqual(opened(), 1);
    assert.deepStrictEqual(store.get(), { kind: "idle" });
  });

  it("says the gate's refusal in the gate's own sentence", async () => {
    const fake = fakePhoneAuth();
    const { opened, store } = storeOver(fake);
    fake.answer({
      code: null,
      kind: "refused",
      message: "That invite code doesn't work.",
      status: 403,
    });
    await store.signUp(NEW_ACCOUNT);
    assert.deepStrictEqual(store.get(), {
      kind: "failed",
      message: "That invite code doesn't work.",
    });
    assert.strictEqual(opened(), 0);
  });
});
