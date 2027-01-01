"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import type { PluginConnection, PluginsOverview } from "@repo/contract/plugins/plugins-schema";
import { raindropTokenInput } from "@repo/contract/plugins/plugins-schema";
import { FieldError, FieldGroup } from "@repo/ui/components/ui/field";
import { useMutation } from "@tanstack/react-query";

import { useAppForm } from "#/lib/form.ts";
import { orpc } from "#/orpc/browser.ts";
import { ConnectedPlugin } from "./connected-plugin.tsx";
import { SetUpPlugin } from "./set-up-plugin.tsx";
import { useVaultRefresh } from "./use-vault-change.ts";

const TokenForm = () => {
  const refresh = useVaultRefresh();

  const connect = useMutation(
    orpc.plugins.raindrop.connect.mutationOptions({ onSuccess: refresh }),
  );

  const form = useAppForm({
    defaultValues: { token: "" },
    onSubmit: ({ value }) => {
      connect.mutate(value);
    },
    validators: { onSubmit: raindropTokenInput },
  });

  return (
    <form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.AppField name="token">
          {(field) => (
            <field.TextField label="Test token" type="password" autoComplete="off" required />
          )}
        </form.AppField>
        {connect.isError ? (
          <FieldError>
            {refusalText(connect.error, "Raindrop couldn't be asked. Try again.")}
          </FieldError>
        ) : null}
        <form.AppForm>
          <form.SubmitButton className="self-start" loading={connect.isPending}>
            Connect Raindrop
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
};

const NewRaindrop = () => (
  <SetUpPlugin
    name="Raindrop"
    detail={<p>New bookmarks come in every hour, with your notes and tags on them. It is free.</p>}
  >
    <ol className="ml-4 list-decimal space-y-2">
      <li>
        Open{" "}
        <a
          className="underline underline-offset-4"
          href="https://app.raindrop.io/settings/integrations"
          rel="noreferrer"
          target="_blank"
        >
          Raindrop&apos;s integrations
        </a>{" "}
        and create an app. Any name will do.
      </li>
      <li>Open the app, create a test token, and paste it below. It opens your account alone.</li>
    </ol>
    <TokenForm />
  </SetUpPlugin>
);

const KnownRaindrop = ({ raindrop }: { raindrop: PluginConnection }) => (
  <ConnectedPlugin
    connection={raindrop}
    disconnect={orpc.plugins.raindrop.disconnect}
    forgets="the token is deleted here"
    name="Raindrop"
    problem={raindrop.problem}
  >
    {raindrop.account === null ? <TokenForm /> : null}
  </ConnectedPlugin>
);

export const RaindropAccount = ({ raindrop }: Pick<PluginsOverview, "raindrop">) =>
  raindrop === null ? <NewRaindrop /> : <KnownRaindrop raindrop={raindrop} />;
