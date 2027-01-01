"use client";

import type { PluginConnection } from "@repo/contract/plugins/plugins-schema";
import { alertDialog } from "@repo/ui/components/alert-dialog";
import { Button } from "@repo/ui/components/ui/button";
import { useMutation } from "@tanstack/react-query";

import { timeAgo } from "#/lib/time-ago.ts";
import type { orpc } from "#/orpc/browser.ts";
import { Plugin } from "./plugin.tsx";
import { useVaultChange } from "./use-vault-change.ts";

const accountDetail = ({ account, checkedAt }: PluginConnection) => {
  if (account === null) {
    return checkedAt === null ? "Not connected yet." : "Signed out.";
  }

  return checkedAt === null
    ? `Connected as ${account}.`
    : `Connected as ${account}. Last checked ${timeAgo(checkedAt)}.`;
};

interface ConnectedPluginProps {
  children: React.ReactNode;
  connection: PluginConnection;
  disconnect: typeof orpc.plugins.x.disconnect;
  /** What disconnecting deletes here, as the end of a sentence. */
  forgets: string;
  name: string;
  problem: string | null;
}

/** A plugin with an account: how it is going, and the way to end it. */
export const ConnectedPlugin = ({
  children,
  connection,
  disconnect,
  forgets,
  name,
  problem,
}: ConnectedPluginProps) => {
  const leave = useMutation(
    disconnect.mutationOptions(useVaultChange(`${name} couldn't be disconnected. Try again.`)),
  );

  return (
    <Plugin
      name={name}
      detail={<p>{accountDetail(connection)}</p>}
      action={
        <Button
          className="-mr-3"
          variant="ghost"
          size="compact"
          aria-label={`Disconnect ${name}`}
          onClick={() => {
            alertDialog.confirm({
              confirmLabel: "Disconnect",
              description: `New bookmarks stop coming in, and ${forgets}. Notes already saved stay in your vault.`,
              onConfirm: async () => {
                await leave.mutateAsync(undefined);
              },
              title: `Disconnect ${name}?`,
            });
          }}
        >
          Disconnect
        </Button>
      }
    >
      {problem === null ? null : (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      {children}
    </Plugin>
  );
};
