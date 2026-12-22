"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { z } from "zod";

import { AUTH_API_PATHS } from "@repo/contract/account/account-schema";
import type { SignUpCodeRequest, SignUpRequest } from "@repo/contract/account/account-schema";
import { SIGN_IN_PATH } from "@repo/contract/workspace-page";
import { Button } from "@repo/ui/components/button";

import { AuthError, AuthField, AuthShell } from "#/components/auth-shell.tsx";
import { fieldValue, leaveForm, useAuthSubmit } from "#/components/auth-submit.ts";
import { SignInCode } from "#/components/sign-in-code.tsx";
import { AUTH_FALLBACK_ERROR } from "#/lib/auth-client.ts";
import { authPageHref, afterSignIn } from "#/lib/next-path.ts";
import type { AuthReturn } from "#/lib/next-path.ts";

const refusalSchema = z.looseObject({ message: z.string().min(1) });

const handedOffSchema = z.looseObject({ redirect: z.literal(true), url: z.string().min(1) });

type Posted =
  | { readonly kind: "accepted"; readonly handedOffTo: string | null }
  | { readonly kind: "refused"; readonly message: string };

const postSignUp = async (path: string, body: SignUpCodeRequest | SignUpRequest) => {
  const response = await fetch(path, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
    method: "POST",
  });

  const answer: unknown = await response.json().catch(() => null);

  if (response.ok) {
    const handedOff = handedOffSchema.safeParse(answer);

    return {
      handedOffTo: handedOff.success ? handedOff.data.url : null,
      kind: "accepted",
    } satisfies Posted;
  }

  const refusal = refusalSchema.safeParse(answer);

  return {
    kind: "refused",
    message: refusal.success ? refusal.data.message : AUTH_FALLBACK_ERROR,
  } satisfies Posted;
};

const refusalOf = (posted: Posted) => (posted.kind === "refused" ? posted.message : null);

interface Applicant extends SignUpCodeRequest {
  readonly name: string;
}

const DetailsStep = ({
  applicant,
  onSent,
}: {
  applicant: Applicant;
  onSent: (applicant: Applicant) => void;
}) => {
  const { busy, error, onSubmit, ready } = useAuthSubmit(async (form) => {
    const typed = {
      email: fieldValue(form, "email").trim(),
      inviteCode: fieldValue(form, "inviteCode").trim(),
      name: fieldValue(form, "name").trim(),
    } satisfies Applicant;

    const refusal = refusalOf(
      await postSignUp(AUTH_API_PATHS.signUpCode, {
        email: typed.email,
        inviteCode: typed.inviteCode,
      }),
    );

    if (refusal === null) {
      onSent(typed);
    }

    return refusal;
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <AuthField
        id="name"
        name="name"
        label="Name"
        autoComplete="name"
        defaultValue={applicant.name}
        required
        autoFocus
      />
      <AuthField
        id="email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        defaultValue={applicant.email}
        required
      />
      <AuthField
        id="inviteCode"
        name="inviteCode"
        label="Invite code"
        autoComplete="off"
        spellCheck={false}
        defaultValue={applicant.inviteCode}
        required
      />
      <AuthError message={error} />
      <Button type="submit" disabled={busy || !ready}>
        {busy ? "Sending a code…" : "Email me a code"}
      </Button>
    </form>
  );
};

const NOBODY: Applicant = { email: "", inviteCode: "", name: "" };

export const SignUpForm = ({ back }: { back: AuthReturn }) => {
  const [applicant, setApplicant] = useState(NOBODY);
  const [step, setStep] = useState<"details" | "code">("details");
  const destination = useRef(afterSignIn(back));

  const { email, inviteCode } = applicant;

  const check = async (code: string) => {
    const posted = await postSignUp(AUTH_API_PATHS.signUp, {
      ...applicant,
      code,
      oauthQuery: back.kind === "connect" ? back.oauthQuery : undefined,
    });

    if (posted.kind === "accepted" && posted.handedOffTo !== null) {
      destination.current = posted.handedOffTo;
    }

    return refusalOf(posted);
  };

  return (
    <AuthShell
      title="Create an account"
      subtitle="Inteligir is invite-only while it's early."
      footer={
        <>
          Already have an account?{" "}
          <Link href={authPageHref(SIGN_IN_PATH, back)} className="underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      {step === "details" ? (
        <DetailsStep
          applicant={applicant}
          onSent={(sent) => {
            setApplicant(sent);
            setStep("code");
          }}
        />
      ) : (
        <SignInCode
          email={email}
          check={check}
          resend={async () =>
            refusalOf(await postSignUp(AUTH_API_PATHS.signUpCode, { email, inviteCode }))
          }
          onAccepted={() => {
            leaveForm(destination.current);
          }}
          onBack={() => {
            setStep("details");
          }}
        />
      )}
    </AuthShell>
  );
};
