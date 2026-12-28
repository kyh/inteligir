"use client";

import { useId } from "react";

import type { ConsentRequest } from "@repo/service/auth/consent-request";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";

import { AuthError, AuthShell } from "#/components/auth-shell.tsx";
import { fieldValue, useAuthSubmit } from "#/components/auth-submit.ts";
import { answerOf, authClient, authErrorMessage } from "#/lib/auth-client.ts";

type Ask = Extract<ConsentRequest, { readonly kind: "ask" }>;

const READING = { vault: "vault:read", workspace: "workspace:read" } as const;

const CHANGES = {
  vault:
    "search, read, change, move and delete the notes in your vault, on every device that syncs it",
  workspace:
    "search and read everything in your workspace, save links, write notes and change your files",
} as const;

const allowedScope = (ask: Ask, readOnly: boolean) =>
  [
    ...(readOnly ? [READING[ask.reaches]] : ask.scopes),
    ...(ask.offlineAccess ? ["offline_access"] : []),
  ].join(" ");

const Publisher = ({ ask }: { ask: Ask }) =>
  ask.assistant.verifiedDomain === null ? (
    <>
      This assistant named itself, so nothing has checked that name. Access is sent to{" "}
      <strong className="text-foreground [overflow-wrap:anywhere]">{ask.redirectTo}</strong>.
    </>
  ) : (
    <>
      Published by <strong className="text-foreground">{ask.assistant.verifiedDomain}</strong>.
      Access is sent to{" "}
      <strong className="text-foreground [overflow-wrap:anywhere]">{ask.redirectTo}</strong>.
    </>
  );

export const ConsentForm = ({ ask, email }: { ask: Ask; email: string }) => {
  const { reaches } = ask;
  const changes = ask.scopes.includes(reaches);
  const offersReadOnly = changes && ask.scopes.includes(READING[reaches]);
  const { name } = ask.assistant;
  const readOnlyId = useId();

  const { busy, error, onSubmit, ready } = useAuthSubmit(async (form) => {
    const accept = fieldValue(form, "decision") === "allow";

    const { error: failure } = await answerOf(
      authClient.oauth2.consent(
        accept
          ? { accept, scope: allowedScope(ask, fieldValue(form, "access") === "read") }
          : { accept },
      ),
    );

    return failure === null ? null : (failure.description ?? authErrorMessage(failure));
  });

  return (
    <AuthShell
      title={
        changes
          ? `Allow ${name} to read and change your ${reaches}?`
          : `Allow ${name} to read your ${reaches}?`
      }
      subtitle={`You're signed in as ${email}.`}
      footer="To stop it, Disconnect it in Settings › Account › Connected assistants: its access ends at once."
    >
      <form onSubmit={onSubmit} className="grid gap-4 text-body">
        <p>
          {changes
            ? `${name} will be able to ${CHANGES[reaches]}.`
            : `${name} will be able to search and read everything in your ${reaches}.`}
        </p>
        <p className="text-muted-foreground">
          <Publisher ask={ask} />
        </p>
        {ask.loopback ? (
          <p role="note" className="rounded-lg border border-border p-3">
            <strong>This sends access to an app on this computer.</strong> Allow it only if you just
            started connecting from that app.
          </p>
        ) : null}
        {offersReadOnly ? (
          <div className="flex items-center gap-2">
            <Checkbox id={readOnlyId} name="access" value="read" />
            <label htmlFor={readOnlyId} className="select-none">
              Only let it read the {reaches}
            </label>
          </div>
        ) : null}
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

export const ConsentRefused = ({ sentence }: { sentence: string }) => (
  <AuthShell title="This didn't connect" subtitle={sentence} footer={null}>
    {null}
  </AuthShell>
);
