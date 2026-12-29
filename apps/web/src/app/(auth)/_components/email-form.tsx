"use client";

import { useState } from "react";
import { PRIVACY_PATH, TERMS_PATH } from "@repo/contract/paths";
import { Button } from "@repo/ui/components/ui/button";
import { FieldError } from "@repo/ui/components/ui/field";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { z } from "zod";

import { AuthHeader } from "#/app/(auth)/_components/auth-header.tsx";
import { authClient } from "#/lib/auth-client.ts";
import { authFailureOf } from "#/lib/auth-failure.ts";
import { useAppForm } from "#/lib/form.ts";
import { goOn, handedOffSchema } from "./go-on.ts";

const emailSchema = z.object({ email: z.email("Enter your email address") });

const codeSchema = z.object({ code: z.string().trim().min(1, "Enter the code") });

const FAILURES: ReadonlyMap<string | undefined, string> = new Map([
  ["INVALID_OTP", "That isn't the code. Check the newest email."],
  ["OTP_EXPIRED", "That code has run out. Send a new one."],
  ["TOO_MANY_ATTEMPTS", "That was one try too many. Send a new code."],
]);

const failureText = (error: Error) => {
  const { code, message } = authFailureOf(error);

  return FAILURES.get(code) ?? message;
};

const sendCode = async (email: string) =>
  await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });

interface EmailStepProps {
  onSent: (email: string) => void;
}

const EmailStep = ({ onSent }: EmailStepProps) => {
  const send = useMutation({
    mutationFn: sendCode,
    networkMode: "always",
    onSuccess: (_, email) => {
      onSent(email);
    },
  });

  const form = useAppForm({
    defaultValues: { email: "" },
    onSubmit: ({ value }) => {
      send.mutate(value.email);
    },
    validators: { onSubmit: emailSchema },
  });

  return (
    <>
      <AuthHeader
        title="Sign in or sign up"
        description="We’ll email you a code. If you’re new, it also makes your account."
      />
      <form
        className="grid gap-4"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppField name="email">
          {(field) => (
            <field.TextField label="Email" type="email" autoComplete="email" autoFocus required />
          )}
        </form.AppField>
        {send.isError ? <FieldError>{failureText(send.error)}</FieldError> : null}
        <form.AppForm>
          <form.SubmitButton loading={send.isPending}>Email me a code</form.SubmitButton>
        </form.AppForm>
        <p className="text-caption text-muted-foreground text-center text-balance">
          By continuing you agree to the{" "}
          <Link className="underline underline-offset-4" href={TERMS_PATH}>
            terms
          </Link>{" "}
          and the{" "}
          <Link className="underline underline-offset-4" href={PRIVACY_PATH}>
            privacy policy
          </Link>
          .
        </p>
      </form>
    </>
  );
};

interface CodeStepProps {
  email: string;
  nextPath: Promise<string>;
  onBack: () => void;
}

const CodeStep = ({ email, nextPath, onBack }: CodeStepProps) => {
  const signIn = useMutation({
    mutationFn: async (otp: string) => await authClient.signIn.emailOtp({ email, otp }),
    networkMode: "always",
    onSuccess: async (data) => {
      if (!handedOffSchema.safeParse(data).success) {
        await goOn(nextPath);
      }
    },
  });

  const resend = useMutation({
    mutationFn: async () => await sendCode(email),
    networkMode: "always",
    onSuccess: () => {
      signIn.reset();
    },
  });

  const form = useAppForm({
    defaultValues: { code: "" },
    onSubmit: ({ value }) => {
      signIn.mutate(value.code.trim());
    },
    validators: { onSubmit: codeSchema },
  });

  const failure = signIn.error ?? resend.error;

  return (
    <>
      <AuthHeader
        title="Check your email"
        description={<span className="wrap-anywhere">We sent a code to {email}.</span>}
      />
      <form
        className="grid gap-4"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppField name="code">
          {(field) => (
            <field.TextField
              label="Code"
              autoComplete="one-time-code"
              inputMode="numeric"
              autoFocus
              required
            />
          )}
        </form.AppField>
        {failure === null ? null : <FieldError>{failureText(failure)}</FieldError>}
        <form.AppForm>
          <form.SubmitButton loading={signIn.isPending || signIn.isSuccess}>
            Sign in
          </form.SubmitButton>
        </form.AppForm>
        <div className="flex gap-2">
          <Button className="flex-1" variant="tertiary" onClick={onBack}>
            Change email
          </Button>
          <Button
            className="flex-1"
            variant="tertiary"
            loading={resend.isPending}
            onClick={() => {
              resend.mutate();
            }}
          >
            {resend.isSuccess ? "Sent a new code" : "Send a new code"}
          </Button>
        </div>
      </form>
    </>
  );
};

interface EmailFormProps {
  /** A promise, awaited only once signed in, so the form renders without waiting for the URL. */
  nextPath: Promise<string>;
}

export const EmailForm = ({ nextPath }: EmailFormProps) => {
  const [email, setEmail] = useState<string | null>(null);

  return email === null ? (
    <EmailStep onSent={setEmail} />
  ) : (
    <CodeStep
      email={email}
      nextPath={nextPath}
      onBack={() => {
        setEmail(null);
      }}
    />
  );
};
