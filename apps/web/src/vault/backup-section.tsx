import type { BackupState } from "@repo/contract/rpc/vault-contract";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { Button } from "@repo/ui/components/button";
import { useMutation } from "@tanstack/react-query";
import { useId } from "react";

import { AuthError, AuthField } from "#/components/auth-shell.tsx";
import { fieldValue } from "#/components/auth-submit.ts";
import { relativeTimeLabel, useNow } from "#/workspace/relative-time.ts";
import { Row, Section } from "#/workspace/settings/settings-chrome.tsx";

import { useChange, useRefresh, useVaultCalls } from "./vault-calls.ts";

const BackupOff = () => {
  const calls = useVaultCalls();
  const id = useId();
  const set = useMutation(calls.backup.set.mutationOptions({ onSuccess: useRefresh() }));

  return (
    <>
      <p className="mt-0 mb-4 text-body text-muted-foreground">
        Our server keeps earlier versions of your notes. Copy them to GitHub too, in case the server
        is lost.
      </p>
      <form
        className="grid max-w-sm gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);

          set.mutate({
            repository: fieldValue(form, "repository"),
            token: fieldValue(form, "token"),
          });
        }}
      >
        <AuthField
          id={`${id}-repository`}
          label="Repository"
          hint="Private, and empty the first time."
          name="repository"
          type="url"
          pattern="https://github\.com/[\w.\-]+/[\w.\-]+"
          title="An address like https://github.com/you/vault-history"
          placeholder="https://github.com/you/vault-history"
          autoComplete="off"
          required
        />
        <AuthField
          id={`${id}-token`}
          label="Token"
          hint="A fine-grained token for that repository only, with Contents: read and write."
          name="token"
          type="password"
          autoComplete="off"
          required
        />
        <AuthError
          message={
            set.error === null ? null : refusalText(set.error, "The backup couldn't be set up.")
          }
        />
        <Button
          type="submit"
          variant="secondary"
          className="justify-self-start"
          disabled={set.isPending}
        >
          {set.isPending ? "Checking…" : "Turn on backup"}
        </Button>
      </form>
    </>
  );
};

const BackupOn = ({ backup }: { backup: Extract<BackupState, { readonly kind: "on" }> }) => {
  const calls = useVaultCalls();
  const nowMs = useNow();

  const clear = useMutation(
    calls.backup.clear.mutationOptions(useChange("The backup couldn't be turned off.")),
  );

  const copied =
    backup.lastPushedAt === null
      ? "Nothing copied since the server last woke."
      : `Last copied ${relativeTimeLabel(Date.parse(backup.lastPushedAt), nowMs, { inSentence: true })}.`;

  return (
    <Row
      label={backup.repository.replace("https://", "")}
      description={
        backup.problem === null ? (
          copied
        ) : (
          <span className="text-destructive select-text">{backup.problem}</span>
        )
      }
    >
      <Button
        variant="secondary"
        disabled={clear.isPending}
        onClick={() => {
          clear.mutate(undefined);
        }}
      >
        Turn off
      </Button>
    </Row>
  );
};

export const BackupSection = ({ backup }: { backup: BackupState }) => (
  <Section id="backup" title="Backup">
    {backup.kind === "on" ? <BackupOn backup={backup} /> : <BackupOff />}
  </Section>
);
