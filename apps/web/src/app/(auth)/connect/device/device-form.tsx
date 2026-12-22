"use client";

import { useId } from "react";

import { shownCode, typedCode } from "@repo/contract/command-sign-in";
import { Button } from "@repo/ui/components/button";

import { AuthError, AuthField, AuthShell } from "#/components/auth-shell.tsx";
import { fieldValue, useAuthSubmit } from "#/components/auth-submit.ts";
import { answerOf, authClient } from "#/lib/auth-client.ts";

const NOT_A_CODE = "That code isn't waiting to sign in. Run inteligir sign-in again for a new one.";

const decide = async (userCode: string, allow: boolean) => {
  const { data, error: unread } = await answerOf(
    authClient.device({ query: { user_code: userCode } }),
  );

  if (unread !== null || data.status !== "pending") {
    return NOT_A_CODE;
  }

  const { error } = await answerOf(
    allow ? authClient.device.approve({ userCode }) : authClient.device.deny({ userCode }),
  );

  return error === null ? null : NOT_A_CODE;
};

export const DeviceForm = ({ code, email }: { code: string; email: string }) => {
  const codeId = useId();

  const { busy, done, error, onSubmit, ready } = useAuthSubmit(
    async (form) =>
      await decide(typedCode(fieldValue(form, "code")), fieldValue(form, "decision") === "allow"),
  );

  if (done) {
    return (
      <AuthShell
        title="All set"
        subtitle="Go back to the command. You can close this tab."
        footer={null}
      >
        {null}
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Sign in the inteligir command?"
      subtitle={`You're signed in as ${email}.`}
      footer="To stop it, sign it out in Settings › Account › Devices."
    >
      <form onSubmit={onSubmit} className="grid gap-4 text-body">
        <p>
          The command on your computer will be able to search and read everything in your workspace,
          save links, write notes and change your files.
        </p>
        <AuthField
          id={codeId}
          name="code"
          label="The code the command shows"
          defaultValue={shownCode(code)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
        />
        <p role="note" className="rounded-lg border border-border p-3">
          <strong>Allow it only if you just ran inteligir sign-in</strong> and this code matches the
          one it shows.
        </p>
        <AuthError message={error} />
        <div className="flex gap-2">
          <Button type="submit" name="decision" value="allow" disabled={busy || !ready}>
            Allow
          </Button>
          <Button
            type="submit"
            name="decision"
            value="deny"
            variant="secondary"
            disabled={busy || !ready}
          >
            Don’t allow
          </Button>
        </div>
      </form>
    </AuthShell>
  );
};
