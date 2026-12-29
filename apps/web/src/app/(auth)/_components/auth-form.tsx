"use client";

import { FieldError } from "@repo/ui/components/ui/field";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { authClient } from "#/lib/auth-client.ts";
import { authFailureOf } from "#/lib/auth-failure.ts";
import { useAppForm } from "#/lib/form.ts";

const formSchema = z.object({ password: z.string().min(1, "Enter your password") });

const handedOff = z.object({ redirect: z.literal(true), url: z.string() });

interface AuthFormProps {
  /** A promise, awaited only once signed in, so the form renders without waiting for the URL. */
  nextPath: Promise<string>;
}

export const AuthForm = ({ nextPath }: AuthFormProps) => {
  const signIn = useMutation({
    mutationFn: async (password: string) =>
      await authClient.$fetch("/sign-in/owner", { body: { password }, method: "POST" }),
    networkMode: "always",
    onSuccess: async (data) => {
      if (handedOff.safeParse(data).success) {
        return;
      }

      // WARNING: a client navigation would follow the redirect to this page that Next kept from before the sign-in.
      window.location.replace(await nextPath);
    },
  });

  const form = useAppForm({
    defaultValues: { password: "" },
    onSubmit: ({ value }) => {
      signIn.mutate(value.password);
    },
    validators: { onSubmit: formSchema },
  });

  return (
    <form
      className="grid gap-4"
      // WARNING: without post, a form sent before the page is ready puts the password in the address.
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="password">
        {(field) => (
          <field.TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
          />
        )}
      </form.AppField>
      {signIn.isError ? <FieldError>{authFailureOf(signIn.error).message}</FieldError> : null}
      <form.AppForm>
        <form.SubmitButton loading={signIn.isPending || signIn.isSuccess}>
          Sign in
        </form.SubmitButton>
      </form.AppForm>
    </form>
  );
};
