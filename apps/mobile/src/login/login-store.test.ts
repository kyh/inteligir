import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fakePhoneAuth } from "../test-support/fake-phone-auth.test-utils.ts";
import type { FakePhoneAuth } from "../test-support/fake-phone-auth.test-utils.ts";
import { createLoginStore } from "./login-store.ts";
import type { LoginState } from "./login-store.ts";

const REQUEST = { code: "123456", email: "ada@example.com" };
const NEW_ACCOUNT = { ...REQUEST, inviteCode: "INVITE-1", name: "Ada" };
const DETAILS = { status: { kind: "idle" }, step: { kind: "details" } };
const CODE_STEP = { kind: "code", sentTo: "ada@example.com" } satisfies LoginState["step"];

const failedAt = (step: LoginState["step"], message: string) => ({
  status: { kind: "failed", message },
  step,
});

const storeOver = (fake: FakePhoneAuth, opens = true) => {
  let opened = 0;

  const store = createLoginStore({
    auth: fake.auth,
    signedIn: async () => {
      if (!opens) {
        throw new Error("The workspace on this iPhone couldn't be opened.");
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
    assert.deepStrictEqual(store.get(), { status: { kind: "busy" }, step: CODE_STEP });
    await store.login(REQUEST);
    await first;

    assert.deepStrictEqual(fake.calls, ["signIn"]);
    assert.strictEqual(opened(), 1);
    assert.deepStrictEqual(store.get(), DETAILS);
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
      assert.deepStrictEqual(store.get(), failedAt(CODE_STEP, said));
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
      assert.deepStrictEqual(store.get(), failedAt({ kind: "details" }, said));
    }

    await store.sendSignInCode("ada@");
    assert.deepStrictEqual(store.get(), failedAt({ kind: "details" }, "Check your email address."));
    assert.deepStrictEqual(fake.calls, []);
  });

  it("signs out again when the Keychain kept no session, so none is held that cannot be used", async () => {
    const fake = fakePhoneAuth();
    fake.keepNothing();
    const { opened, store } = storeOver(fake);
    await store.login(REQUEST);
    assert.deepStrictEqual(
      store.get(),
      failedAt(CODE_STEP, "This iPhone couldn't keep your sign-in."),
    );
    assert.deepStrictEqual(fake.calls, ["signIn", "signOut"]);
    assert.strictEqual(opened(), 0);
  });

  it("signs out again when the workspace does not open under it", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake, false);
    await store.login(REQUEST);
    assert.deepStrictEqual(
      store.get(),
      failedAt(CODE_STEP, "The workspace on this iPhone couldn't be opened."),
    );
    assert.deepStrictEqual(fake.calls, ["signIn", "signOut"]);
    assert.strictEqual(fake.held(), null);
  });
});

describe("the phone's sign-in code", () => {
  it("is asked once for the email, then asks for the code sent to it", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake);
    const asked = store.sendSignInCode(" ada@example.com ");
    assert.deepStrictEqual(store.get(), { status: { kind: "busy" }, step: { kind: "details" } });
    await store.sendSignInCode("ada@example.com");
    await asked;
    assert.deepStrictEqual(fake.calls, ["sendSignInCode"]);
    assert.deepStrictEqual(store.get(), { status: { kind: "idle" }, step: CODE_STEP });
  });

  it("keeps the code step when a new code is refused", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake);
    await store.sendSignInCode("ada@example.com");
    fake.answer({ code: null, kind: "refused", message: "Too many requests.", status: 429 });
    await store.sendSignInCode("ada@example.com");
    assert.deepStrictEqual(store.get(), failedAt(CODE_STEP, "Too many requests."));
  });

  it("drops the code step's refusal when another email is used", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake);
    await store.sendSignInCode("ada@example.com");
    fake.answer({ code: "INVALID_OTP", kind: "refused", message: "Invalid OTP", status: 400 });
    await store.login(REQUEST);
    store.back();
    assert.deepStrictEqual(store.get(), DETAILS);
  });

  it("stays on the code step while a code is being entered", async () => {
    const fake = fakePhoneAuth();
    const { store } = storeOver(fake);
    fake.answer({ code: "INVALID_OTP", kind: "refused", message: "Invalid OTP", status: 400 });
    const entering = store.login(REQUEST);
    store.back();
    await entering;
    assert.deepStrictEqual(
      store.get(),
      failedAt(CODE_STEP, "That code didn't work. Check it, or send a new one."),
    );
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
    await store.sendSignUpCode({ email: "ada@example.com", inviteCode: "INVITE-1" });
    assert.deepStrictEqual(
      store.get(),
      failedAt({ kind: "details" }, "That invite code doesn't work."),
    );
    assert.deepStrictEqual(fake.calls, ["sendSignUpCode"]);
  });
});

describe("the phone's sign-up", () => {
  it("makes the account through the invite gate and opens its workspace", async () => {
    const fake = fakePhoneAuth();
    const { opened, store } = storeOver(fake);
    await store.signUp(NEW_ACCOUNT);
    assert.deepStrictEqual(fake.calls, ["signUp"]);
    assert.strictEqual(opened(), 1);
    assert.deepStrictEqual(store.get(), DETAILS);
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
    assert.deepStrictEqual(store.get(), failedAt(CODE_STEP, "That invite code doesn't work."));
    assert.strictEqual(opened(), 0);
  });
});
