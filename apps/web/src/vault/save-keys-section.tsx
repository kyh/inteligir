import type { SyncMode } from "@repo/contract/rpc/vault-contract";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { fieldValue } from "#/components/auth-submit.ts";
import { relativeTimeLabel, useNow } from "#/workspace/relative-time.ts";
import { Row, Section } from "#/workspace/settings/settings-chrome.tsx";

import { AddressRow } from "./address-row.tsx";
import { useChange, useRefresh, useVaultCalls } from "./vault-calls.ts";

interface MadeKey {
  readonly key: string;
  readonly name: string;
}

interface SaveKey {
  readonly createdAt: number;
  readonly id: string;
  readonly name: string;
  readonly usedAt: number | null;
}

const NewKey = ({ onMade }: { onMade: (made: MadeKey) => void }) => {
  const calls = useVaultCalls();
  const refresh = useRefresh();

  const create = useMutation(
    calls.saveKeys.create.mutationOptions({
      ...useChange("The key couldn't be made."),
      onSuccess: ({ key }, { name }) => {
        onMade({ key, name });
      },
      onSettled: refresh,
    }),
  );

  return (
    <form
      className="flex items-center gap-2 py-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        create.mutate({ name: fieldValue(new FormData(event.currentTarget), "name") });
      }}
    >
      <Input
        aria-label="What the key is for"
        name="name"
        placeholder="What it's for, such as Phone shortcut"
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

export const SaveKeysSection = ({
  mode,
  saveKeys,
  saveUrl,
}: {
  mode: SyncMode;
  saveKeys: readonly SaveKey[];
  saveUrl: string;
}) => {
  const calls = useVaultCalls();
  const nowMs = useNow();
  const [made, setMade] = useState<MadeKey | null>(null);

  const remove = useMutation(
    calls.saveKeys.delete.mutationOptions(useChange("The key couldn't be deleted.")),
  );

  return (
    <Section id="save-keys" title="Saving pages">
      <p className="mt-0 mb-1 text-body text-muted-foreground">
        A key lets one app or shortcut save web pages into your vault&apos;s Bookmarks folder. It
        can&apos;t read anything.
        {mode === "two-way" ? null : " Saving starts once two-way sync is on."}
      </p>
      <AddressRow label="Save address" value={saveUrl} />
      {saveKeys.map((key) => (
        <Row
          key={key.id}
          label={key.name}
          description={
            key.usedAt === null
              ? "Never used"
              : `Last used ${relativeTimeLabel(key.usedAt, nowMs, { inSentence: true })}`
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
      {made === null ? (
        <NewKey onMade={setMade} />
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
    </Section>
  );
};
