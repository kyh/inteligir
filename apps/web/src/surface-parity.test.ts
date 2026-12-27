import { APP_GAPS, appCalls } from "@repo/client/test-support/app-calls.test-utils";
import { parityProblems } from "@repo/contract/test-support/surface-parity.test-utils";
import assert from "node:assert/strict";
import { it } from "node:test";

const SIGN_IN = "signing in and out is better-auth's own route, outside the contract";

const ALLOW = "a browser page is where a person allows another program in, on better-auth's route";

// the Mac app shows this app's workspace, so this holds it too
const EXCEPTIONS = {
  extras: {
    "authClient.device": ALLOW,
    "authClient.device.approve": ALLOW,
    "authClient.device.deny": ALLOW,
    "authClient.emailOtp.sendVerificationOtp": SIGN_IN,
    "authClient.getSession": SIGN_IN,
    "authClient.oauth2.consent": ALLOW,
    "authClient.signIn.emailOtp": SIGN_IN,
    "authClient.signIn.social": SIGN_IN,
    "authClient.signOut": SIGN_IN,
  },
  gaps: {
    ...APP_GAPS,
    "workspace.files.createFolder": "a folder is made with files.create, which keeps its place too",
  },
};

it("does on the web and Mac what the contract does, or says why not", async () => {
  assert.deepStrictEqual(parityProblems(EXCEPTIONS, await appCalls(import.meta.dirname)), []);
});
