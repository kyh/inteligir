import { refusalText } from "@repo/contract/rpc/refusal-text";
import { LoadingState } from "@repo/ui/ai/loading-state";
import { Button } from "@repo/ui/components/button";
import { fieldClasses } from "@repo/ui/components/input";
import { cn } from "@repo/ui/lib/cn";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useId } from "react";

import { AuthError, AuthField } from "#/components/auth-shell.tsx";
import { fieldValue } from "#/components/auth-submit.ts";
import { WorkspaceAnswer } from "#/workspace/cloud/needs-connection.tsx";
import { Section } from "#/workspace/settings/settings-chrome.tsx";

import { useRefresh, useVaultCalls } from "./vault-calls.ts";

const formOf = (event: React.SubmitEvent<HTMLFormElement>) => {
  event.preventDefault();

  return new FormData(event.currentTarget);
};

const NEEDS_CODE = "Obsidian asks for the two-factor code from your authenticator app.";

export const SignInToObsidian = () => {
  const calls = useVaultCalls();
  const refresh = useRefresh();
  const id = useId();

  const signIn = useMutation(
    calls.obsidian.signIn.mutationOptions({
      onSuccess: async ({ kind }) => {
        if (kind === "signed-in") {
          await refresh();
        }
      },
    }),
  );

  const needsCode = signIn.data?.kind === "needs-code";

  const refusal = () => {
    if (signIn.error !== null) {
      return refusalText(signIn.error, "Signing in didn't work. Try again.");
    }

    if (signIn.data?.kind === "refused") {
      return signIn.data.message;
    }

    return null;
  };

  return (
    <Section id="obsidian" title="Sign in to Obsidian">
      <p className="mt-0 mb-4 text-body text-muted-foreground">
        Your password goes to Obsidian&apos;s own sync app, which runs on our server, and isn&apos;t
        kept. The app keeps a sign-in token.
      </p>
      <form
        className="grid max-w-sm gap-4"
        onSubmit={(event) => {
          const form = formOf(event);

          signIn.mutate({
            code: fieldValue(form, "code"),
            email: fieldValue(form, "email"),
            password: fieldValue(form, "password"),
          });
        }}
      >
        <AuthField
          id={`${id}-email`}
          label="Obsidian email"
          name="email"
          type="email"
          autoComplete="off"
          required
        />
        <AuthField
          id={`${id}-password`}
          label="Obsidian password"
          name="password"
          type="password"
          autoComplete="off"
          required
        />
        <AuthField
          id={`${id}-code`}
          label={needsCode ? "Two-factor code" : "Two-factor code, if you use one"}
          hint={needsCode ? NEEDS_CODE : undefined}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={20}
          required={needsCode}
        />
        <AuthError message={signIn.isPending ? null : refusal()} />
        <Button type="submit" className="justify-self-start" disabled={signIn.isPending}>
          {signIn.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </Section>
  );
};

export const ChooseVault = () => {
  const calls = useVaultCalls();
  const refresh = useRefresh();
  const id = useId();
  const vaults = useQuery(calls.obsidian.listVaults.queryOptions());
  const choose = useMutation(calls.obsidian.chooseVault.mutationOptions({ onSuccess: refresh }));

  return (
    <Section id="obsidian" title="Choose a vault">
      <p className="mt-0 mb-4 text-body text-muted-foreground">
        It downloads here, and nothing is sent back to Obsidian until you turn on two-way sync.
      </p>
      <WorkspaceAnswer
        query={vaults}
        failed="Your vaults couldn't be listed. Reload to try again."
        loading={<LoadingState label="Asking Obsidian for your vaults" />}
      >
        {(data) =>
          data.vaults.length === 0 ? (
            <p className="m-0 text-body">
              This Obsidian account has no synced vault. Turn on Sync for one in Obsidian, then
              reload.
            </p>
          ) : (
            <form
              className="grid max-w-sm gap-4"
              onSubmit={(event) => {
                const form = formOf(event);

                choose.mutate({
                  encryptionPassword: fieldValue(form, "password"),
                  vaultId: fieldValue(form, "vault"),
                });
              }}
            >
              <div className="grid gap-1.5">
                <label htmlFor={`${id}-vault`} className="text-body text-muted-foreground">
                  Vault
                </label>
                <select
                  id={`${id}-vault`}
                  name="vault"
                  required
                  className={cn(fieldClasses, "h-9 bg-background")}
                >
                  {data.vaults.map((vault) => (
                    <option key={vault.id} value={vault.id}>
                      {vault.name}
                    </option>
                  ))}
                </select>
              </div>
              <AuthField
                id={`${id}-password`}
                label="Encryption password, if the vault has one"
                name="password"
                type="password"
                autoComplete="off"
              />
              <AuthError
                message={
                  choose.error === null
                    ? null
                    : refusalText(choose.error, "That vault couldn't be connected. Try again.")
                }
              />
              <Button type="submit" className="justify-self-start" disabled={choose.isPending}>
                {choose.isPending ? "Connecting…" : "Use this vault"}
              </Button>
            </form>
          )
        }
      </WorkspaceAnswer>
    </Section>
  );
};
