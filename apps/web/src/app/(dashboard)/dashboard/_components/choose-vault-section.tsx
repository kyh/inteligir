"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import { chooseVaultInput } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { FieldError, FieldGroup } from "@repo/ui/components/ui/field";
import { useMutation, useQuery } from "@tanstack/react-query";

import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { useAppForm } from "#/lib/form.ts";
import { orpc } from "#/orpc/browser.ts";
import { useVaultChange, useVaultRefresh } from "./use-vault-change.ts";
import { Waiting } from "./waiting.tsx";

interface ChooseVaultFormProps {
  vaults: readonly { id: string; name: string }[];
}

const ChooseVaultForm = ({ vaults }: ChooseVaultFormProps) => {
  const refresh = useVaultRefresh();

  const choose = useMutation(
    orpc.vault.obsidian.chooseVault.mutationOptions({ onSuccess: refresh }),
  );

  const form = useAppForm({
    defaultValues: { encryptionPassword: "", vaultId: vaults[0]?.id ?? "" },
    onSubmit: ({ value }) => {
      choose.mutate(value);
    },
    validators: { onSubmit: chooseVaultInput },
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
        <form.AppField name="vaultId">
          {(field) => (
            <field.SelectField
              label="Vault"
              options={vaults.map(({ id, name }) => ({ label: name, value: id }))}
            />
          )}
        </form.AppField>
        <form.AppField name="encryptionPassword">
          {(field) => (
            <field.TextField
              label="Encryption password, if the vault has one"
              type="password"
              autoComplete="off"
            />
          )}
        </form.AppField>
        {choose.isError ? (
          <FieldError>
            {refusalText(choose.error, "That vault couldn't be connected. Try again.")}
          </FieldError>
        ) : null}
        <form.AppForm>
          <form.SubmitButton className="self-start" loading={choose.isPending}>
            Use this vault
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
};

const Vaults = () => {
  const vaults = useQuery(orpc.vault.obsidian.listVaults.queryOptions());

  if (vaults.data === undefined) {
    return vaults.isError ? (
      <FieldError>
        {refusalText(vaults.error, "Your vaults couldn't be listed. Reload to try again.")}
      </FieldError>
    ) : (
      <Waiting>Asking Obsidian for your vaults</Waiting>
    );
  }

  return vaults.data.vaults.length === 0 ? (
    <p>This Obsidian account has no synced vault. Turn on Sync for one in Obsidian, then reload.</p>
  ) : (
    <ChooseVaultForm vaults={vaults.data.vaults} />
  );
};

const OtherAccount = () => {
  const signOut = useMutation(
    orpc.vault.remove.mutationOptions(useVaultChange("Signing out didn't work. Try again.")),
  );

  return (
    <Row
      label="Not the account you meant?"
      action={
        <Button
          size="compact"
          variant="tertiary"
          loading={signOut.isPending}
          onClick={() => {
            signOut.mutate(undefined);
          }}
        >
          Sign out of Obsidian
        </Button>
      }
    />
  );
};

export const ChooseVaultSection = () => (
  <Section
    title="Choose a vault"
    description={
      <p>
        This server keeps a copy it can read, even if your vault is encrypted in Obsidian. Nothing
        is sent back until you turn on two-way sync.
      </p>
    }
  >
    <Panel>
      <div>
        <Vaults />
      </div>
      <OtherAccount />
    </Panel>
  </Section>
);
