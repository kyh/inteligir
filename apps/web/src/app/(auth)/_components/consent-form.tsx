"use client";

import { useId, useState } from "react";
import type { ConsentRequest } from "@repo/service/auth/consent-request";
import { Button } from "@repo/ui/components/ui/button";
import { Checkbox } from "@repo/ui/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@repo/ui/components/ui/field";
import { useMutation } from "@tanstack/react-query";

import { AuthHeader } from "#/app/(auth)/_components/auth-header.tsx";
import { authClient } from "#/lib/auth-client.ts";
import { authFailureOf } from "#/lib/auth-failure.ts";
import { useIsHydrated } from "#/lib/use-is-hydrated.ts";

type Ask = Extract<ConsentRequest, { readonly kind: "ask" }>;

const READ_SCOPE = "vault:read";
const CHANGE_SCOPE = "vault";

const allowedScope = (ask: Ask, readOnly: boolean) =>
  [
    ...(readOnly ? [READ_SCOPE] : ask.scopes),
    ...(ask.offlineAccess ? ["offline_access"] : []),
  ].join(" ");

const Strong = (props: { children: React.ReactNode }) => (
  <strong className="text-foreground text-strong wrap-anywhere">{props.children}</strong>
);

const Publisher = ({ ask }: { ask: Ask }) => (
  <p className="text-muted-foreground">
    {ask.assistant.verifiedDomain === null ? (
      "This assistant named itself, so nothing has checked that name."
    ) : (
      <>
        Published by <Strong>{ask.assistant.verifiedDomain}</Strong>.
      </>
    )}{" "}
    Access is sent to <Strong>{ask.redirectTo}</Strong>.
  </p>
);

export const ConsentForm = ({ ask }: { ask: Ask }) => {
  const readOnlyId = useId();
  const hydrated = useIsHydrated();
  const [readOnly, setReadOnly] = useState(false);
  const { name } = ask.assistant;
  const changes = ask.scopes.includes(CHANGE_SCOPE);

  const answer = useMutation({
    mutationFn: async (accept: boolean) =>
      await authClient.oauth2.consent(
        accept ? { accept, scope: allowedScope(ask, readOnly) } : { accept },
      ),
    networkMode: "always",
  });

  const busy = !hydrated || answer.isPending || answer.isSuccess;

  return (
    <>
      <AuthHeader
        title={`Allow ${name} to ${changes ? "read and change" : "read"} your vault?`}
        description="It asked to connect to your Obsidian vault."
      />
      <div className="grid gap-4">
        <p>
          {changes
            ? `${name} will be able to search and read your notes. While two-way sync is on, it can also change, move and delete them, on every device that syncs the vault.`
            : `${name} will be able to search and read everything in your vault.`}
        </p>
        <Publisher ask={ask} />
        {ask.loopback ? (
          <p role="note" className="rounded-xl border p-3">
            <strong className="text-strong">This sends access to an app on this computer.</strong>{" "}
            Allow it only if you just started connecting from that app.
          </p>
        ) : null}
        {changes && ask.scopes.includes(READ_SCOPE) ? (
          <Field orientation="horizontal">
            <Checkbox id={readOnlyId} checked={readOnly} onCheckedChange={setReadOnly} />
            <FieldLabel htmlFor={readOnlyId}>Only let it read</FieldLabel>
          </Field>
        ) : null}
        {answer.isError ? <FieldError>{authFailureOf(answer.error).message}</FieldError> : null}
        <div className="flex gap-2">
          <Button
            className="flex-1"
            variant="tertiary"
            disabled={busy}
            onClick={() => {
              answer.mutate(false);
            }}
          >
            Don&apos;t allow
          </Button>
          <Button
            className="flex-1"
            disabled={busy}
            loading={answer.isPending && answer.variables}
            onClick={() => {
              answer.mutate(true);
            }}
          >
            Allow
          </Button>
        </div>
        <p className="text-muted-foreground text-center text-balance">
          You can disconnect it on the Vault page at any time.
        </p>
      </div>
    </>
  );
};
