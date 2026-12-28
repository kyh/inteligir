"use client";

import { useId } from "react";
import { refusalText } from "@repo/contract/client/orpc-error";
import { IMPORT_MAX } from "@repo/contract/connections/connections-schema";
import { Field, FieldDescription, FieldError, FieldLabel } from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import { useMutation } from "@tanstack/react-query";

import { tiktokFavorites } from "#/lib/tiktok-favorites.ts";
import { orpc } from "#/orpc/browser.ts";
import { Connection } from "./connection.tsx";
import { useVaultRefresh } from "./use-vault-change.ts";

class UnreadableFileError extends Error {
  override readonly name = "UnreadableFileError";
}

const importFavorites = async (file: File) => {
  const links = tiktokFavorites(await file.text());

  if (links === null) {
    throw new UnreadableFileError(
      "That isn't a JSON file. Unzip what TikTok sent, and choose the .json file inside.",
    );
  }

  if (links.length === 0) {
    throw new UnreadableFileError("There are no favorite videos in that file.");
  }

  let added = 0;

  for (let at = 0; at < links.length; at += IMPORT_MAX) {
    // oxlint-disable-next-line no-await-in-loop -- a long list goes in parts, one after the other
    const part = await orpc.connections.tiktok.import.call({
      links: links.slice(at, at + IMPORT_MAX),
    });

    added += part.added;
  }

  return added;
};

const videos = (count: number) => `${String(count)} ${count === 1 ? "video" : "videos"}`;

const failureOf = (error: Error) =>
  error instanceof UnreadableFileError
    ? error.message
    : refusalText(error, "The favorites couldn't be brought in. Try again.");

export const TikTokImport = () => {
  const id = useId();
  const refresh = useVaultRefresh();
  const bring = useMutation({ mutationFn: importFavorites, onSettled: refresh });

  return (
    <Connection
      name="TikTok"
      detail={
        <p>
          TikTok only lets apps read favorites in Europe, so new ones don&apos;t come in by
          themselves. Save a video by sharing it here from Android, or by asking Claude. Older
          favorites come in from a file.
        </p>
      }
    >
      <Field data-invalid={bring.isError} className="gap-1.5">
        <FieldLabel htmlFor={id}>Your TikTok data</FieldLabel>
        <Input
          id={id}
          type="file"
          accept="application/json,.json"
          aria-invalid={bring.isError}
          disabled={bring.isPending}
          onChange={(event) => {
            const [file] = event.target.files ?? [];

            if (file !== undefined) {
              bring.mutate(file);
            }
          }}
        />
        <FieldDescription>
          In TikTok, open Settings › Account › Download your data and ask for JSON. Unzip the
          download, then choose the .json file here. Only the links to your favorite videos are sent
          to this site.
        </FieldDescription>
        {bring.isError ? <FieldError>{failureOf(bring.error)}</FieldError> : null}
        {bring.isSuccess ? (
          <output className="text-sm">
            {bring.data === 0
              ? "Every video in that file was brought in before."
              : `${videos(bring.data)} added. They're saved over the next hours.`}
          </output>
        ) : null}
      </Field>
    </Connection>
  );
};
