"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { z } from "zod";

import { Button } from "@repo/ui/components/button";

import { AuthError, AuthField, AuthShell } from "#/components/auth-shell.tsx";
import {
  CONNECTION_FAILED,
  fieldValue,
  leaveForm,
  useAuthSubmit,
} from "#/components/auth-submit.ts";
import { ClaudeButton } from "#/components/claude-button.tsx";
import { SignInCode } from "#/components/sign-in-code.tsx";
import { answerOf, authClient, authErrorMessage } from "#/lib/auth-client.ts";
import { authPageHref, signedInLanding } from "#/lib/next-path.ts";
import type { AuthReturn } from "#/lib/next-path.ts";
import { siteConfig } from "#/lib/site-config.ts";

const handedOffSchema = z.object({ redirect: z.literal(true), url: z.string() });

const sendCode = async (email: string) => {
  const { error } = await answerOf(
    authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
  );

  return error === null ? null : authErrorMessage(error);
};

const EmailStep = ({ email, onSent }: { email: string; onSent: (email: string) => void }) => {
  const { busy, error, onSubmit, ready } = useAuthSubmit(async (form) => {
    const typed = fieldValue(form, "email").trim();
    const refusal = await sendCode(typed);

    if (refusal === null) {
      onSent(typed);
    }

    return refusal;
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <AuthField
        id="email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        defaultValue={email}
        required
        autoFocus
      />
      <AuthError message={error} />
      <Button type="submit" disabled={busy || !ready}>
        {busy ? "Sending a code…" : "Email me a code"}
      </Button>
    </form>
  );
};

type ClaudeState =
  | { readonly kind: "idle" | "redirecting" }
  | { readonly kind: "failed"; readonly message: string };

const ClaudeChoice = ({ back, failure }: { back: AuthReturn; failure: string | null }) => {
  const [state, setState] = useState<ClaudeState>({ kind: "idle" });

  const start = async () => {
    setState({ kind: "redirecting" });

    try {
      const { error } = await answerOf(
        authClient.signIn.social({
          callbackURL: signedInLanding(back),
          errorCallbackURL: `${window.location.pathname}${window.location.search}`,
          provider: "claude",
        }),
      );

      if (error !== null) {
        setState({ kind: "failed", message: authErrorMessage(error) });
      }
    } catch {
      setState({ kind: "failed", message: CONNECTION_FAILED });
    }
  };

  return (
    <div className="grid gap-4">
      <ClaudeButton
        className="w-full"
        redirecting={state.kind === "redirecting"}
        onClick={() => {
          if (state.kind !== "redirecting") {
            void start();
          }
        }}
      />
      <AuthError message={state.kind === "failed" ? state.message : failure} />
    </div>
  );
};

const Or = () => (
  <div className="my-6 flex items-center gap-3 text-caption text-muted-foreground">
    <span className="h-px flex-1 bg-border" />
    or
    <span className="h-px flex-1 bg-border" />
  </div>
);

interface SignInFormProps {
  back: AuthReturn;
  claude: boolean;
  /** Claude's connector dialog sent the person (`idp_hint=claude`): open on Claude alone. */
  claudeFirst: boolean;
  claudeFailure: string | null;
}

export const SignInForm = ({ back, claude, claudeFirst, claudeFailure }: SignInFormProps) => {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [claudeOnly, setClaudeOnly] = useState(claudeFirst);
  const handedOff = useRef(false);

  const check = async (otp: string) => {
    const { data, error } = await answerOf(authClient.signIn.emailOtp({ email, otp }));

    if (error !== null) {
      return authErrorMessage(error);
    }

    handedOff.current = handedOffSchema.safeParse(data).success;

    return null;
  };

  if (claudeOnly) {
    return (
      <AuthShell
        title={`Continue to ${siteConfig.name} with Claude`}
        subtitle={`Sign in to ${siteConfig.name} with your Claude account.`}
        footer={
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => {
              setClaudeOnly(false);
            }}
          >
            Use a different login
          </button>
        }
      >
        <ClaudeChoice back={back} failure={claudeFailure} />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle={siteConfig.description}
      footer={
        <>
          No account?{" "}
          <Link href={authPageHref("/app/sign-up", back)} className="underline underline-offset-4">
            Sign up
          </Link>
        </>
      }
    >
      {step === "email" ? (
        <>
          {claude ? (
            <>
              <ClaudeChoice back={back} failure={claudeFailure} />
              <Or />
            </>
          ) : null}
          <EmailStep
            email={email}
            onSent={(sent) => {
              setEmail(sent);
              setStep("code");
            }}
          />
        </>
      ) : (
        <SignInCode
          email={email}
          check={check}
          resend={async () => await sendCode(email)}
          onAccepted={() => {
            if (!handedOff.current) {
              leaveForm(signedInLanding(back));
            }
          }}
          onBack={() => {
            setStep("email");
          }}
        />
      )}
    </AuthShell>
  );
};
