"use client";

import { useState } from "react";
import { refusalText } from "@repo/contract/client/orpc-error";
import type {
  ConnectionsOverview,
  XConnection,
} from "@repo/contract/connections/connections-schema";
import { xAppInput } from "@repo/contract/connections/connections-schema";
import { alertDialog } from "@repo/ui/components/alert-dialog";
import { Button } from "@repo/ui/components/ui/button";
import { FieldError, FieldGroup } from "@repo/ui/components/ui/field";
import { useMutation } from "@tanstack/react-query";

import { CopyField } from "@repo/ui/components/copy-field";
import { useAppForm } from "#/lib/form.ts";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { Connection } from "./connection.tsx";
import { useVaultChange } from "./use-vault-change.ts";

const useConnectX = () =>
  useMutation(
    orpc.connections.x.connect.mutationOptions({
      onSuccess: ({ url }) => {
        window.location.assign(url);
      },
    }),
  );

const NOT_CONNECTED = "X couldn't be asked. Try again.";

const SetUpX = ({ callbackUrl }: { callbackUrl: string }) => {
  const connect = useConnectX();

  const form = useAppForm({
    defaultValues: { clientId: "", clientSecret: "" },
    onSubmit: ({ value }) => {
      connect.mutate({ app: value });
    },
    validators: { onSubmit: xAppInput },
  });

  return (
    <div className="space-y-6">
      <ol className="ml-4 list-decimal space-y-2">
        <li>
          Open{" "}
          <a
            className="underline underline-offset-4"
            href="https://console.x.com"
            rel="noreferrer"
            target="_blank"
          >
            X&apos;s developer console
          </a>{" "}
          with the account whose bookmarks you want. Add credits and make an app.
        </li>
        <li>
          In the app&apos;s user authentication settings, choose Web App and Read, and paste the
          callback address below. Where it asks for a website, use this site&apos;s address.
        </li>
        <li>Copy the app&apos;s OAuth 2.0 client ID and client secret, and paste them below.</li>
      </ol>
      <CopyField label="Callback address" value={callbackUrl} />
      <form
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <FieldGroup>
          <form.AppField name="clientId">
            {(field) => <field.TextField label="Client ID" autoComplete="off" required />}
          </form.AppField>
          <form.AppField name="clientSecret">
            {(field) => (
              <field.TextField label="Client secret" type="password" autoComplete="off" required />
            )}
          </form.AppField>
          {connect.isError ? (
            <FieldError>{refusalText(connect.error, NOT_CONNECTED)}</FieldError>
          ) : null}
          <form.AppForm>
            <form.SubmitButton className="self-start" loading={connect.isPending}>
              Continue to X
            </form.SubmitButton>
          </form.AppForm>
        </FieldGroup>
      </form>
    </div>
  );
};

const NewX = ({ callbackUrl }: { callbackUrl: string }) => {
  const [open, setOpen] = useState(false);

  return (
    <Connection
      name="X"
      detail={
        <p>
          New bookmarks come in every hour, with their text and pictures. X charges for this: about
          $1 a month, through a developer app of your own.
        </p>
      }
      action={
        <Button
          variant="tertiary"
          size="compact"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
        >
          {open ? "Close" : "Set up X"}
        </Button>
      }
    >
      {open ? <SetUpX callbackUrl={callbackUrl} /> : null}
    </Connection>
  );
};

const accountDetail = ({ account, checkedAt }: XConnection) => {
  if (account === null) {
    return checkedAt === null ? "Not connected yet." : "Signed out.";
  }

  return checkedAt === null
    ? `Connected as ${account}.`
    : `Connected as ${account}. Last checked ${timeAgo(checkedAt)}.`;
};

const REMOVING = {
  confirmLabel: "Remove",
  description: "This deletes the client ID and client secret kept here.",
  title: "Remove the X setup?",
};

const DISCONNECTING = {
  confirmLabel: "Disconnect",
  description:
    "New bookmarks stop coming in, and the app's client ID and secret are deleted here. Notes already saved stay in your vault.",
  title: "Disconnect X?",
};

const KnownX = ({ x }: { x: XConnection }) => {
  const connect = useConnectX();

  const disconnect = useMutation(
    orpc.connections.x.disconnect.mutationOptions(
      useVaultChange("X couldn't be disconnected. Try again."),
    ),
  );

  const unfinished = x.account === null && x.checkedAt === null;
  const leaving = unfinished ? REMOVING : DISCONNECTING;

  const failure = connect.isError ? refusalText(connect.error, NOT_CONNECTED) : x.problem;

  return (
    <Connection
      name="X"
      detail={<p>{accountDetail(x)}</p>}
      action={
        <Button
          className="-mr-3"
          variant="ghost"
          size="compact"
          aria-label={`${leaving.confirmLabel} X`}
          onClick={() => {
            alertDialog.confirm({
              ...leaving,
              onConfirm: async () => {
                await disconnect.mutateAsync(undefined);
              },
            });
          }}
        >
          {leaving.confirmLabel}
        </Button>
      }
    >
      {failure === null ? null : (
        <p role="alert" className="text-destructive">
          {failure}
        </p>
      )}
      {x.account === null ? (
        <Button
          variant="tertiary"
          loading={connect.isPending}
          onClick={() => {
            connect.mutate({ app: null });
          }}
        >
          {unfinished ? "Try again" : "Connect again"}
        </Button>
      ) : null}
    </Connection>
  );
};

export const XAccount = ({ x, xCallbackUrl }: Pick<ConnectionsOverview, "x" | "xCallbackUrl">) =>
  x === null ? <NewX callbackUrl={xCallbackUrl} /> : <KnownX x={x} />;
