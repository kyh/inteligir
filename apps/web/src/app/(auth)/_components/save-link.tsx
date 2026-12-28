"use client";

import { refusalText } from "@repo/contract/client/orpc-error";
import { DASHBOARD_PATH } from "@repo/contract/paths";
import { Button } from "@repo/ui/components/button";
import { FieldError } from "@repo/ui/components/field";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";

import { AuthHeader } from "#/app/(auth)/_components/auth-header.tsx";
import { useIsHydrated } from "#/lib/use-is-hydrated.ts";
import { orpc } from "#/orpc/browser.ts";

/** Asks before it saves: any page can link here, and agents read what is saved. */
export const SaveLink = ({ url }: { url: string }) => {
  const hydrated = useIsHydrated();
  const save = useMutation(orpc.vault.savePage.mutationOptions());

  if (save.isSuccess) {
    return (
      <output className="block space-y-6">
        <AuthHeader
          title={save.data.created ? "Saved" : "Saved already"}
          description={<span className="wrap-anywhere">{save.data.path}</span>}
        />
        <p className="text-muted-foreground text-center text-sm">
          You can close this, or{" "}
          <Link className="underline underline-offset-4" href={DASHBOARD_PATH}>
            open your vault&apos;s page
          </Link>
          .
        </p>
      </output>
    );
  }

  return (
    <>
      <AuthHeader
        title={save.isPending ? "Saving…" : "Save this page?"}
        description="It goes in your vault's Bookmarks folder."
      />
      <p className="line-clamp-3 text-center text-sm wrap-anywhere">{url}</p>
      {save.isError ? (
        <FieldError className="text-center">
          {refusalText(save.error, "The page couldn't be saved. Try again.")}
        </FieldError>
      ) : null}
      <Button
        disabled={!hydrated}
        loading={save.isPending}
        onClick={() => {
          save.mutate({ url });
        }}
      >
        Save
      </Button>
      <p className="text-muted-foreground text-center text-sm">
        Saving can take a minute. Keep this open until it&apos;s done.
      </p>
    </>
  );
};
