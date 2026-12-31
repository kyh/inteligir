"use client";

import { useState } from "react";
import { PRIVACY_PATH, TERMS_PATH } from "@repo/contract/paths";
import { usernameSchema } from "@repo/contract/username";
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

const newPersonSchema = z.object({ username: usernameSchema });

const FAILURES: ReadonlyMap<string | undefined, string> = new Map([
  ["INVALID_OTP", "That isn't the code. Only the newest one works."],
  ["OTP_EXPIRED", "That code has run out. Get a new one."],
  ["TOO_MANY_ATTEMPTS", "That was one try too many. Get a new code."],
]);

const failureText = (error: Error) => {
  const { code, message } = authFailureOf(error);

  return FAILURES.get(code) ?? message;
};

const isRightCodeOfNewPerson = (error: Error) => authFailureOf(error).code === "USER_NOT_FOUND";

const sendCode = async (email: string) =>
  await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });

interface EmailStepProps {
  onSent: (email: string) => void;
  sendsEmail: boolean;
}

const EmailStep = ({ onSent, sendsEmail }: EmailStepProps) => {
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
        description={
          sendsEmail
            ? "We’ll email you a code. If you’re new, you’ll pick a username next."
            : "This site sends no email, so your code goes to its server logs. If you’re new, you’ll pick a username next."
        }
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
          <form.SubmitButton loading={send.isPending}>
            {sendsEmail ? "Email me a code" : "Make a code"}
          </form.SubmitButton>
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
  onNew: (code: string) => void;
  sendsEmail: boolean;
}

const CodeStep = ({ email, nextPath, onBack, onNew, sendsEmail }: CodeStepProps) => {
  const signIn = useMutation({
    mutationFn: async (otp: string) => {
      await authClient.emailOtp.checkVerificationOtp({ email, otp, type: "sign-in" });

      return await authClient.signIn.emailOtp({ email, otp });
    },
    networkMode: "always",
    onError: (error, otp) => {
      if (isRightCodeOfNewPerson(error)) {
        onNew(otp);
      }
    },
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

  const [ask, done] = sendsEmail
    ? ["Send a new code", "Sent a new code"]
    : ["Make a new code", "Made a new code"];

  return (
    <>
      <AuthHeader
        title={sendsEmail ? "Check your email" : "Check the server logs"}
        description={
          <span className="wrap-anywhere">
            {sendsEmail
              ? `We sent a code to ${email}.`
              : `The code for ${email} is there, not in your email.`}
          </span>
        }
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
            {resend.isSuccess ? done : ask}
          </Button>
        </div>
      </form>
    </>
  );
};

interface UsernameStepProps {
  code: string;
  email: string;
  nextPath: Promise<string>;
  onBack: () => void;
}

const UsernameStep = ({ code, email, nextPath, onBack }: UsernameStepProps) => {
  const signUp = useMutation({
    mutationFn: async (username: string) =>
      await authClient.signIn.emailOtp({ email, otp: code, username }),
    networkMode: "always",
    onSuccess: async (data) => {
      if (!handedOffSchema.safeParse(data).success) {
        await goOn(nextPath);
      }
    },
  });

  const form = useAppForm({
    defaultValues: { username: "" },
    onSubmit: ({ value }) => {
      signUp.mutate(value.username);
    },
    validators: { onSubmit: newPersonSchema },
  });

  return (
    <>
      <AuthHeader
        title="Pick a username"
        description="3 to 16 letters, numbers or hyphens. You can’t change it later."
      />
      <form
        className="grid gap-4"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.AppField name="username">
          {(field) => (
            <field.TextField
              label="Username"
              autoCapitalize="none"
              autoComplete="username"
              autoFocus
              required
              spellCheck={false}
            />
          )}
        </form.AppField>
        {signUp.isError ? <FieldError>{failureText(signUp.error)}</FieldError> : null}
        <form.AppForm>
          <form.SubmitButton loading={signUp.isPending || signUp.isSuccess}>
            Make my account
          </form.SubmitButton>
        </form.AppForm>
        <Button variant="tertiary" onClick={onBack}>
          Use another email
        </Button>
      </form>
    </>
  );
};

interface EmailFormProps {
  /** A promise, awaited only once signed in, so the form renders without waiting for the URL. */
  nextPath: Promise<string>;
  /** Whether this site emails its codes. Otherwise whoever runs it finds them in its logs. */
  sendsEmail: boolean;
}

type Step =
  | { name: "email" }
  | { email: string; name: "code" }
  | { code: string; email: string; name: "username" };

export const EmailForm = ({ nextPath, sendsEmail }: EmailFormProps) => {
  const [step, setStep] = useState<Step>({ name: "email" });

  const startOver = () => {
    setStep({ name: "email" });
  };

  if (step.name === "email") {
    return (
      <EmailStep
        sendsEmail={sendsEmail}
        onSent={(email) => {
          setStep({ email, name: "code" });
        }}
      />
    );
  }

  const { email } = step;

  return step.name === "code" ? (
    <CodeStep
      email={email}
      nextPath={nextPath}
      sendsEmail={sendsEmail}
      onBack={startOver}
      onNew={(code) => {
        setStep({ code, email, name: "username" });
      }}
    />
  ) : (
    <UsernameStep code={step.code} email={email} nextPath={nextPath} onBack={startOver} />
  );
};
