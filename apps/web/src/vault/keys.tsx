import type { AccessKey, AccessKeyKind } from "@repo/contract/rpc/vault-contract";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { fieldValue } from "#/components/auth-submit.ts";
import { Row } from "#/components/section.tsx";
import { relativeTimeLabel, useNow } from "#/lib/relative-time.ts";

import { AddressRow } from "./address-row.tsx";
import { useChange, useRefresh, useVaultCalls } from "./vault-calls.ts";

interface MadeKey {
  readonly key: string;
  readonly name: string;
}

const NewKey = ({
  kind,
  onMade,
  placeholder,
}: {
  kind: AccessKeyKind;
  onMade: (made: MadeKey) => void;
  placeholder: string;
}) => {
  const calls = useVaultCalls();
  const refresh = useRefresh();

  const create = useMutation(
    calls.keys.create.mutationOptions({
      ...useChange("The key couldn't be made."),
      onSuccess: ({ key }, { name }) => {
        onMade({ key, name });
      },
      onSettled: refresh,
    }),
  );

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate({ kind, name: fieldValue(new FormData(event.currentTarget), "name") });
      }}
    >
      <Input
        aria-label="What the key is for"
        name="name"
        placeholder={placeholder}
        maxLength={60}
        autoComplete="off"
        required
      />
      <Button type="submit" variant="secondary" disabled={create.isPending}>
        Make a key
      </Button>
    </form>
  );
};

const KIND_LABELS = {
  save: { many: "Save keys", one: "Save key" },
  vault: { many: "Agent keys", one: "Agent key" },
} as const satisfies Record<AccessKeyKind, { many: string; one: string }>;

/** One kind of key: those there are, and making another. */
export const Keys = ({
  keys,
  kind,
  placeholder,
  what,
}: {
  keys: readonly AccessKey[];
  kind: AccessKeyKind;
  placeholder: string;
  what: string;
}) => {
  const calls = useVaultCalls();
  const nowMs = useNow();
  const [made, setMade] = useState<MadeKey | null>(null);

  const remove = useMutation(
    calls.keys.delete.mutationOptions(useChange("The key couldn't be deleted.")),
  );

  return (
    <>
      {made === null ? (
        <Row label={KIND_LABELS[kind].many} description={what} stacked>
          <NewKey kind={kind} onMade={setMade} placeholder={placeholder} />
        </Row>
      ) : (
        <div aria-live="polite" className="mt-4 rounded-lg border border-border px-4 pb-4">
          <div>
            <AddressRow
              label={`Key for ${made.name}`}
              description={
                <span className="text-foreground">Copy it now. It isn&apos;t shown again.</span>
              }
              primary
              value={made.key}
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setMade(null);
            }}
          >
            Done
          </Button>
        </div>
      )}
      {keys
        .filter((key) => key.kind === kind)
        .map((key) => (
          <Row
            key={key.id}
            label={key.name}
            description={
              key.usedAt === null
                ? `${KIND_LABELS[kind].one}, never used`
                : `${KIND_LABELS[kind].one}, last used ${relativeTimeLabel(key.usedAt, nowMs, { inSentence: true })}`
            }
          >
            <Button
              variant="ghost"
              aria-label={`Delete ${key.name}`}
              disabled={remove.isPending && remove.variables.id === key.id}
              onClick={() => {
                remove.mutate({ id: key.id });
              }}
            >
              Delete
            </Button>
          </Row>
        ))}
    </>
  );
};
