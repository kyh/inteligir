"use client";

import { useId } from "react";

import type { ConsentRequest } from "@repo/service/auth/consent-request";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";

import { AuthError, AuthShell } from "#/components/auth-shell.tsx";
import { fieldValue, useAuthSubmit } from "#/components/auth-submit.ts";
import { answerOf, authClient } from "#/lib/auth-client.ts";

type Ask = Extract<ConsentRequest, { readonly kind: "ask" }>;

const READ_SCOPE = "vault:read";
const CHANGE_SCOPE = "vault";

const allowedScope = (ask: Ask, readOnly: boolean) =>
  [
    ...(readOnly ? [READ_SCOPE] : ask.scopes),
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

export const ConsentForm = ({ ask }: { ask: Ask }) => {
  const changes = ask.scopes.includes(CHANGE_SCOPE);
  const offersReadOnly = changes && ask.scopes.includes(READ_SCOPE);
  const { name } = ask.assistant;
  const readOnlyId = useId();

  const { busy, error, onSubmit, ready } = useAuthSubmit(async (form) => {
    const accept = fieldValue(form, "decision") === "allow";

    const { refusal } = await answerOf(
      authClient.oauth2.consent(
        accept
          ? { accept, scope: allowedScope(ask, fieldValue(form, "access") === "read") }
          : { accept },
      ),
    );

    return refusal;
  });

  return (
    <AuthShell
      title={
        changes
          ? `Allow ${name} to read and change your vault?`
          : `Allow ${name} to read your vault?`
      }
      subtitle="It asked to connect to your Obsidian vault."
      footer="You can disconnect it on your vault's page at any time."
    >
      <form onSubmit={onSubmit} className="grid gap-4 text-body">
        <p>
          {changes
            ? `${name} will be able to search, read, change, move and delete your notes. Once two-way sync is on, that reaches every device that syncs the vault.`
            : `${name} will be able to search and read everything in your vault.`}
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
              Only let it read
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
