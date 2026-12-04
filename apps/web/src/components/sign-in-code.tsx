"use client";

import { useState } from "react";

import { SIGN_IN_CODE_LENGTH } from "@repo/contract/account/account-schema";
import { OTPInput } from "@repo/ui/components/otp-input";

import { AuthError } from "#/components/auth-shell.tsx";
import { CONNECTION_FAILED } from "#/components/auth-submit.ts";

type Refusal = string | null;

type CodeStep =
  | { readonly kind: "typing" | "sending" | "sent" | "checking" | "accepted" }
  | { readonly kind: "refused"; readonly message: string };

const afterResend = (refusal: Refusal) =>
  (refusal === null ? { kind: "sent" } : { kind: "refused", message: refusal }) satisfies CodeStep;

const LINK_BUTTON =
  "text-caption text-muted-foreground underline underline-offset-4 disabled:opacity-50";

/** The second step of signing in or up: the code mailed to `email`, typed into digit boxes. */
export const SignInCode = ({
  email,
  check,
  resend,
  onAccepted,
  onBack,
}: {
  email: string;
  check: (code: string) => Promise<Refusal>;
  resend: () => Promise<Refusal>;
  onAccepted: () => void;
  onBack: () => void;
}) => {
  const [step, setStep] = useState<CodeStep>({ kind: "typing" });

  const verify = async (code: string) => {
    setStep({ kind: "checking" });
    const refusal = await check(code).catch(() => CONNECTION_FAILED);
    setStep(refusal === null ? { kind: "accepted" } : { kind: "refused", message: refusal });

    return refusal === null;
  };

  const sendAgain = async () => {
    setStep({ kind: "sending" });
    const refusal = await resend().catch(() => CONNECTION_FAILED);
    setStep((current) => (current.kind === "sending" ? afterResend(refusal) : current));
  };

  const busy = step.kind === "sending" || step.kind === "checking" || step.kind === "accepted";

  return (
    <div className="grid gap-4">
      <p className="text-center text-body text-muted-foreground">
        We sent a {SIGN_IN_CODE_LENGTH}-digit code to{" "}
        <span className="text-foreground">{email}</span>.
      </p>
      <label htmlFor="code" className="sr-only">
        Sign-in code
      </label>
      <OTPInput
        id="code"
        name="code"
        length={SIGN_IN_CODE_LENGTH}
        group
        autoFocus
        verify={verify}
        onSuccess={onAccepted}
      />
      <AuthError message={step.kind === "refused" ? step.message : null} />
      {step.kind === "sent" ? (
        <output className="block text-center text-caption text-muted-foreground">
          Sent a new code.
        </output>
      ) : null}
      <div className="flex justify-between">
        <button type="button" className={LINK_BUTTON} disabled={busy} onClick={onBack}>
          Use a different email
        </button>
        <button
          type="button"
          className={LINK_BUTTON}
          disabled={busy}
          onClick={() => {
            void sendAgain();
          }}
        >
          {step.kind === "sending" ? "Sending…" : "Send a new code"}
        </button>
      </div>
    </div>
  );
};
