"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import type { PluginsOverview, PluginConnection } from "@repo/contract/plugins/plugins-schema";
import { xAppInput } from "@repo/contract/plugins/plugins-schema";
import { Button } from "@repo/ui/components/ui/button";
import { FieldError, FieldGroup } from "@repo/ui/components/ui/field";
import { useMutation } from "@tanstack/react-query";

import { CopyField } from "@repo/ui/components/copy-field";
import { useAppForm } from "#/lib/form.ts";
import { orpc } from "#/orpc/browser.ts";
import { ConnectedPlugin } from "./connected-plugin.tsx";
import { SetUpPlugin } from "./set-up-plugin.tsx";

const useConnectX = () =>
  useMutation(
    orpc.plugins.x.connect.mutationOptions({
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
    <>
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
    </>
  );
};

const NewX = ({ callbackUrl }: { callbackUrl: string }) => (
  <SetUpPlugin
    name="X"
    detail={
      <p>
        New bookmarks come in every hour, with their text and pictures. X charges for this: about $1
        a month, through a developer app of your own.
      </p>
    }
  >
    <SetUpX callbackUrl={callbackUrl} />
  </SetUpPlugin>
);

const KnownX = ({ x }: { x: PluginConnection }) => {
  const connect = useConnectX();
  const isUnfinished = x.account === null && x.checkedAt === null;

  return (
    <ConnectedPlugin
      connection={x}
      disconnect={orpc.plugins.x.disconnect}
      forgets="the app's client ID and secret are deleted here"
      name="X"
      problem={connect.isError ? refusalText(connect.error, NOT_CONNECTED) : x.problem}
    >
      {x.account === null ? (
        <Button
          variant="tertiary"
          loading={connect.isPending}
          onClick={() => {
            connect.mutate({ app: null });
          }}
        >
          {isUnfinished ? "Try again" : "Connect again"}
        </Button>
      ) : null}
    </ConnectedPlugin>
  );
};

export const XAccount = ({ x, xCallbackUrl }: Pick<PluginsOverview, "x" | "xCallbackUrl">) =>
  x === null ? <NewX callbackUrl={xCallbackUrl} /> : <KnownX x={x} />;
