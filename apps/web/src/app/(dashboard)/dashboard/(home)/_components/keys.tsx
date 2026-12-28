"use client";

import { useState } from "react";
import type { AccessKey, AccessKeyKind } from "@repo/contract/vault/vault-schema";
import { createKeyInput } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { CopyField } from "#/components/copy-field.tsx";
import { useAppForm } from "#/lib/form.ts";
import { timeAgo } from "#/lib/time-ago.ts";
import { orpc } from "#/orpc/browser.ts";
import { AccessList, AccessRow } from "./access-list.tsx";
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

const KeyList = ({ keys, label }: { keys: readonly AccessKey[]; label: string }) => {
  const remove = useMutation(
    orpc.vault.keys.delete.mutationOptions(
      useVaultChange("The key couldn't be deleted. Try again."),
    ),
  );

  return (
    <AccessList label={label}>
      {keys.map((key) => (
        <AccessRow
          key={key.id}
          name={key.name}
          detail={key.usedAt === null ? "Never used" : `Last used ${timeAgo(key.usedAt)}`}
        >
          <Button
            variant="ghost"
            size="compact"
            aria-label={`Delete ${key.name}`}
            loading={remove.isPending && remove.variables.id === key.id}
            onClick={() => {
              remove.mutate({ id: key.id });
            }}
          >
            Delete
          </Button>
        </AccessRow>
      ))}
    </AccessList>
  );
};

interface KeysProps {
  description: string;
  keys: readonly AccessKey[];
  kind: AccessKeyKind;
  label: string;
  nameLabel: string;
  placeholder: string;
}

/** One kind of key: those there are, and making another. */
export const Keys = ({ description, keys, kind, label, nameLabel, placeholder }: KeysProps) => {
  const [made, setMade] = useState<MadeKey | null>(null);
  const ofKind = keys.filter((key) => key.kind === kind);

  return (
    <div className="space-y-3">
      {ofKind.length === 0 ? (
        <h3 className="text-subtitle text-strong">{label}</h3>
      ) : (
        <KeyList keys={ofKind} label={label} />
      )}
      {made === null ? (
        <NewKey kind={kind} nameLabel={nameLabel} onMade={setMade} placeholder={placeholder} />
      ) : (
        <output className="block space-y-4 rounded-xl border p-4">
          <CopyField
            label={`Key for ${made.name}`}
            description="Copy it now. It isn't shown again."
            value={made.key}
          />
          <Button
            variant="tertiary"
            onClick={() => {
              setMade(null);
            }}
          >
            Done
          </Button>
        </output>
      )}
      <p className="text-caption text-muted-foreground">{description}</p>
    </div>
  );
};
