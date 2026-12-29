"use client";

import { useState } from "react";
import type { AccessKey, AccessKeyKind } from "@repo/contract/vault/vault-schema";
import { createKeyInput } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { CopyField } from "#/components/copy-field.tsx";
import { Panel, Row } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import { useAppForm } from "#/lib/form.ts";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { useVaultChange, useVaultRefresh } from "./use-vault-change.ts";

interface MadeKey {
  key: string;
  name: string;
}

interface NewKeyProps {
  kind: AccessKeyKind;
  nameLabel: string;
  onMade: (made: MadeKey) => void;
  placeholder: string;
}

const NewKey = ({ kind, nameLabel, onMade, placeholder }: NewKeyProps) => {
  const refresh = useVaultRefresh();

  const create = useMutation(
    orpc.vault.keys.create.mutationOptions({
      ...useVaultChange("The key couldn't be made. Try again."),
      onSettled: refresh,
      onSuccess: ({ key }, { name }) => {
        onMade({ key, name });
      },
    }),
  );

  const form = useAppForm({
    defaultValues: { name: "" },
    onSubmit: ({ value }) => {
      create.mutate({ kind, name: value.name });
    },
    validators: { onSubmit: createKeyInput.pick({ name: true }) },
  });

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            label={nameLabel}
            placeholder={placeholder}
            maxLength={60}
            autoComplete="off"
            required
          />
        )}
      </form.AppField>
      <form.AppForm>
        <form.SubmitButton variant="tertiary" loading={create.isPending}>
          Make a key
        </form.SubmitButton>
      </form.AppForm>
    </form>
  );
};

const KeyRow = ({ made }: { made: AccessKey }) => {
  const remove = useMutation(
    orpc.vault.keys.delete.mutationOptions(
      useVaultChange("The key couldn't be deleted. Try again."),
    ),
  );

  return (
    <Row
      label={made.name}
      hint={made.usedAt === null ? "Never used" : `Last used ${timeAgo(made.usedAt)}`}
      action={
        <Button
          className="-mr-3"
          variant="ghost"
          size="compact"
          aria-label={`Delete ${made.name}`}
          loading={remove.isPending}
          onClick={() => {
            remove.mutate({ id: made.id });
          }}
        >
          Delete
        </Button>
      }
    />
  );
};

interface KeysProps {
  description: string;
  keys: readonly AccessKey[];
  kind: AccessKeyKind;
  nameLabel: string;
  placeholder: string;
  title: string;
}

/** One kind of key: those there are, and making another. */
export const Keys = ({ description, keys, kind, nameLabel, placeholder, title }: KeysProps) => {
  const [made, setMade] = useState<MadeKey | null>(null);

  return (
    <Section title={title} description={<p>{description}</p>}>
      <Panel>
        {keys
          .filter((key) => key.kind === kind)
          .map((key) => (
            <KeyRow key={key.id} made={key} />
          ))}
        {made === null ? (
          <NewKey kind={kind} nameLabel={nameLabel} onMade={setMade} placeholder={placeholder} />
        ) : (
          <output className="flex flex-col gap-4">
            <CopyField
              label={`Key for ${made.name}`}
              description="Copy it now. It isn't shown again."
              value={made.key}
            />
            <Button
              className="self-start"
              size="compact"
              variant="tertiary"
              onClick={() => {
                setMade(null);
              }}
            >
              Done
            </Button>
          </output>
        )}
      </Panel>
    </Section>
  );
};
