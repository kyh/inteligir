"use client";

import { z } from "zod";

import { VAULT_PAGE_PATH } from "@repo/contract/paths";
import { Button } from "@repo/ui/components/button";

import { AuthError, AuthField, AuthShell } from "#/components/auth-shell.tsx";
import { fieldValue, useAuthSubmit } from "#/components/auth-submit.ts";
import { answerOf, authClient } from "#/lib/auth-client.ts";

/** An assistant is waiting to connect, and the auth client is already on its way there. */
const handedOff = z.object({ redirect: z.literal(true), url: z.string() });

const signIn = async (form: FormData, goTo: string) => {
  const { data, refusal } = await answerOf(
    authClient.$fetch("/sign-in/owner", {
      body: { password: fieldValue(form, "password") },
      method: "POST",
    }),
  );

  if (refusal !== null) {
    return refusal;
  }

  if (!handedOff.safeParse(data).success) {
    window.location.replace(goTo);
  }

  return null;
};

export const SignInForm = ({ goTo = VAULT_PAGE_PATH }: { goTo?: string }) => {
  const { busy, error, onSubmit, ready } = useAuthSubmit(async (form) => await signIn(form, goTo));

  return (
    <AuthShell title="Sign in" subtitle="Use the password you set when you deployed this site.">
      <form onSubmit={onSubmit} className="grid gap-4">
        <AuthField
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
        />
        <AuthError message={error} />
        <Button type="submit" disabled={busy || !ready}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
};
