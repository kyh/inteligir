"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import { signInToObsidianInput } from "@repo/contract/vault/vault-schema";
import { FieldError, FieldGroup } from "@repo/ui/components/ui/field";
import { useMutation } from "@tanstack/react-query";

import { Panel } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { useAppForm } from "#/lib/form.ts";
import { orpc } from "#/orpc/browser.ts";
import { useVaultRefresh } from "./use-vault-change.ts";

export const ObsidianSignInSection = () => {
  const refresh = useVaultRefresh();

  const signIn = useMutation(
    orpc.vault.obsidian.signIn.mutationOptions({
      onSuccess: async ({ kind }) => {
        if (kind === "signed-in") {
          await refresh();
        }
      },
    }),
  );

  const form = useAppForm({
    defaultValues: { code: "", email: "", password: "" },
    onSubmit: ({ value }) => {
      signIn.mutate(value);
    },
    validators: { onSubmit: signInToObsidianInput },
  });

  const needsCode = signIn.data?.kind === "needs-code";

  const refusal = () => {
    if (signIn.isError) {
      return refusalText(signIn.error, "Signing in didn't work. Try again.");
    }

    return signIn.data?.kind === "refused" ? signIn.data.message : null;
  };

  const refused = refusal();

  return (
    <Section
      title="Sign in to Obsidian"
      description={
        <>
          <p>You need an Obsidian Sync subscription.</p>
          <p>
            Your password goes to Obsidian&apos;s own sync app, which runs on this server, and
            isn&apos;t kept. The app keeps a sign-in token.
          </p>
        </>
      }
    >
      <Panel>
        <form
          method="post"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField name="email">
              {(field) => (
                <field.TextField label="Obsidian email" type="email" autoComplete="off" required />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => (
                <field.TextField
                  label="Obsidian password"
                  type="password"
                  autoComplete="off"
                  required
                />
              )}
            </form.AppField>
            <form.AppField name="code">
              {(field) => (
                <field.TextField
                  label={needsCode ? "Two-factor code" : "Two-factor code, if you use one"}
                  description={
                    needsCode
                      ? "Obsidian asks for the code from your authenticator app."
                      : undefined
                  }
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={20}
                  required={needsCode}
                />
              )}
            </form.AppField>
            {refused === null ? null : <FieldError>{refused}</FieldError>}
            <form.AppForm>
              <form.SubmitButton className="self-start" loading={signIn.isPending}>
                Sign in to Obsidian
              </form.SubmitButton>
            </form.AppForm>
          </FieldGroup>
        </form>
      </Panel>
    </Section>
  );
};
