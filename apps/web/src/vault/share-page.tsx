import { refusalText } from "@repo/contract/rpc/refusal-text";
import { Button } from "@repo/ui/components/button";
import { QueryClientProvider, useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { AuthError, AuthShell } from "#/components/auth-shell.tsx";

import { createPageQueryClient, createVaultCalls } from "./vault-calls.ts";

const titleOf = (saved: { created: boolean } | undefined) => {
  if (saved === undefined) {
    return "Save this page?";
  }

  return saved.created ? "Saved" : "Saved already";
};

/** It asks first: any page or email could link here, and what is saved is read by agents. */
const Share = ({ url }: { url: string }) => {
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [calls] = useState(createVaultCalls);
  const { data, error, isPending, mutate } = useMutation(calls.savePage.mutationOptions());

  return (
    <AuthShell
      title={titleOf(data)}
      subtitle={data?.path ?? "It goes in your vault's Bookmarks folder."}
    >
      <div aria-live="polite" className="grid gap-4">
        <p className="line-clamp-3 text-center text-caption text-muted-foreground [overflow-wrap:anywhere]">
          {url}
        </p>
        <AuthError
          message={
            error === null ? null : refusalText(error, "The page couldn't be saved. Try again.")
          }
        />
        {data === undefined ? (
          <Button
            disabled={isPending}
            onClick={() => {
              mutate({ url });
            }}
          >
            {isPending ? "Saving…" : "Save"}
          </Button>
        ) : (
          <p className="text-center text-caption text-muted-foreground">You can close this now.</p>
        )}
        {isPending ? (
          <p className="text-center text-caption text-muted-foreground">
            This can take a minute. Keep it open until it&apos;s done.
          </p>
        ) : null}
      </div>
    </AuthShell>
  );
};

const SharePage = ({ url }: { url: string }) => {
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [queryClient] = useState(createPageQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <Share url={url} />
    </QueryClientProvider>
  );
};

export default SharePage;
