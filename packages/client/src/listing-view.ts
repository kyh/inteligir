import type { FileKind } from "@repo/contract/files/file-kind";
import type { listedFileSchema } from "@repo/contract/workspace/workspace-wire";
import type { z } from "zod";

export interface ListingView<R extends { readonly id: string } = z.infer<typeof listedFileSchema>> {
  readonly files: readonly R[];
  readonly total: number;
  readonly kindCounts: Readonly<Record<FileKind, number>>;
}

export const listingView = <R extends { readonly id: string }>(
  pages: readonly ListingView<R>[],
) => {
  const last = pages.at(-1);

  if (last === undefined) {
    return;
  }

  const seen = new Set<string>();

  const files = pages.flatMap((page) =>
    page.files.filter((row) => {
      if (seen.has(row.id)) {
        return false;
      }

      seen.add(row.id);

      return true;
    }),
  );

  return { files, kindCounts: last.kindCounts, total: last.total } satisfies
    | ListingView<R>
    | undefined;
};
