import type { SignUpCodeRequest, SignUpRequest } from "@repo/contract/account/account-schema";
import { SIGN_IN_CODE_LENGTH, signInCodeRefusal } from "@repo/contract/account/account-schema";
import { z } from "zod";
import type { AuthAnswer, PhoneAuth } from "../auth/phone-auth.ts";
import { messageOf } from "../lib/error-message.ts";
import { createExternalStore } from "../lib/external-store.ts";
import type { ReadableStore } from "../lib/external-store.ts";

type LoginStep = { readonly kind: "details" } | { readonly kind: "code"; readonly sentTo: string };

type LoginStatus =
  | { readonly kind: "idle" | "busy" }
  | { readonly kind: "failed"; readonly message: string };

export interface LoginState {
  readonly step: LoginStep;
  readonly status: LoginStatus;
}

const DETAILS: LoginState = { status: { kind: "idle" }, step: { kind: "details" } };

const emailSchema = z.string().trim().pipe(z.email());

const loginRequestSchema = z.strictObject({
  code: z.string().trim().length(SIGN_IN_CODE_LENGTH).regex(/^\d+$/u),
  email: emailSchema,
});

type LoginRequest = z.input<typeof loginRequestSchema>;

export interface LoginStoreArgs {
  readonly auth: Pick<
    PhoneAuth,
    "cookie" | "sendSignInCode" | "sendSignUpCode" | "signIn" | "signOut" | "signUp"
  >;
  readonly signedIn: () => Promise<void>;
}

export interface LoginStore extends ReadableStore<LoginState> {
  readonly sendSignInCode: (email: string) => Promise<void>;
  readonly sendSignUpCode: (request: SignUpCodeRequest) => Promise<void>;
  readonly login: (request: LoginRequest) => Promise<void>;
  readonly signUp: (request: SignUpRequest) => Promise<void>;
  readonly back: () => void;
}

const DID_NOT_WORK = "That didn't work. Check your connection and try again.";
const NOT_AN_EMAIL = "Check your email address.";
const NOT_A_CODE = `Enter the ${String(SIGN_IN_CODE_LENGTH)}-digit code from the email.`;
const NOT_KEPT = "This iPhone couldn't keep your sign-in.";

export const saidOf = (answer: Exclude<AuthAnswer, { kind: "accepted" }>) => {
  if (answer.kind === "unreachable") {
    return DID_NOT_WORK;
  }

  return (
    signInCodeRefusal(answer.code) ??
    (answer.status >= 500 || answer.message === null ? DID_NOT_WORK : answer.message)
  );
};

export const createLoginStore = (args: LoginStoreArgs) => {
  const state = createExternalStore(DETAILS);
  const busy = () => state.get().status.kind === "busy";

  const at = (step: LoginStep, status: LoginStatus) => {
    state.set({ status, step });
  };

  const fail = (message: string) => {
    at(state.get().step, { kind: "failed", message });
  };

  const failed = async (message: string) => {
    await args.auth.signOut();
    fail(message);
  };

  const enter = async (sentTo: string, ask: () => Promise<AuthAnswer>) => {
    at({ kind: "code", sentTo }, { kind: "busy" });
    const answer = await ask();

    if (answer.kind !== "accepted") {
      fail(saidOf(answer));

      return;
    }

    let kept: string | null;

    try {
      kept = await args.auth.cookie();
    } catch (error) {
      await failed(`${NOT_KEPT} ${messageOf(error)}`);

      return;
    }

    if (kept === null) {
      await failed(NOT_KEPT);

      return;
    }

    try {
      await args.signedIn();
      state.set(DETAILS);
    } catch (error) {
      await failed(messageOf(error));
    }
  };

  const send = async (sentTo: string, ask: () => Promise<AuthAnswer>) => {
    if (busy()) {
      return;
    }

    at(state.get().step, { kind: "busy" });
    const answer = await ask();

    if (answer.kind !== "accepted") {
      fail(saidOf(answer));

      return;
    }

    at({ kind: "code", sentTo }, { kind: "idle" });
  };

  return {
    back() {
      if (!busy()) {
        state.set(DETAILS);
      }
    },
    get: state.get,
    async login(request) {
      if (busy()) {
        return;
      }

      const asked = loginRequestSchema.safeParse(request);

      if (!asked.success) {
        fail(emailSchema.safeParse(request.email).success ? NOT_A_CODE : NOT_AN_EMAIL);

        return;
      }

      await enter(asked.data.email, async () => await args.auth.signIn(asked.data));
    },
    async sendSignInCode(email) {
      if (busy()) {
        return;
      }

      const asked = emailSchema.safeParse(email);

      if (!asked.success) {
        fail(NOT_AN_EMAIL);

        return;
      }

      await send(asked.data, async () => await args.auth.sendSignInCode(asked.data));
    },
    async sendSignUpCode(request) {
      await send(request.email.trim(), async () => await args.auth.sendSignUpCode(request));
    },
    async signUp(request) {
      if (busy()) {
        return;
      }

      await enter(request.email.trim(), async () => await args.auth.signUp(request));
    },
    subscribe: state.subscribe,
  } satisfies LoginStore;
};
