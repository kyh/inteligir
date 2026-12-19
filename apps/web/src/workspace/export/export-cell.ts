import { deferred } from "@repo/contract/deferred";
import type { containerCountSchema } from "@repo/contract/workspace/workspace-wire";
import type { z } from "zod";

import { V1_BLOBS_PATH } from "@repo/contract/workspace/workspace-blobs";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { LISTING_PAGE_MAX } from "@repo/contract/workspace/workspace-wire";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { v1Client } from "@repo/contract/rpc/call-outcome";
import type { SessionEnd, V1Transport } from "@repo/contract/rpc/call-outcome";
import { isOrpcError, NotFoundError } from "@repo/contract/rpc/v1-errors";

export type ContainerNode = Pick<z.infer<typeof containerCountSchema>, "id" | "parentId" | "title">;

interface ListedPage {
  readonly files: readonly { readonly id: string; readonly fields: WorkspaceFileFields }[];
  readonly cursor: number | null;
}

export interface WholeFile {
  readonly id: string;
  readonly fields: WorkspaceFileFields;
  readonly blocks: readonly BodyBlock[];
}

export interface ExportCell {
  readonly folders: () => Promise<readonly ContainerNode[]>;
  readonly listed: (cursor: number) => Promise<ListedPage>;
  readonly file: (id: string) => Promise<WholeFile | null>;
  readonly attachments: (id: string) => Promise<readonly string[]>;
  readonly blob: (sha: string) => Promise<Blob | null>;
}

const FILE_TRIES = 5;
const BUSY_STATUS = 429;
const MISSING_STATUS = 404;

const waitOut = async (retryAfter: string | null) => {
  const seconds = Number(retryAfter);
  const waited = deferred();
  setTimeout(waited.resolve, Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 1000);
  await waited.promise;
};

export const exportCellOver = (transport: V1Transport, onSessionEnd: (end: SessionEnd) => void) => {
  const { workspace } = v1Client(transport, onSessionEnd);

  return {
    attachments: async (id) => {
      const { files } = await workspace.files.attachments({ id });

      return files.map((attached) => attached.id);
    },
    blob: async (sha) => {
      for (let tries = 1; tries <= FILE_TRIES; tries += 1) {
        const response = await transport.fetch(
          new Request(`${transport.origin}${V1_BLOBS_PATH}/${sha}`),
        );

        if (response.ok) {
          return await response.blob();
        }

        await response.body?.cancel();

        if (response.status === MISSING_STATUS) {
          return null;
        }

        if (response.status !== BUSY_STATUS) {
          throw new Error(`the file answered ${String(response.status)}`);
        }

        await waitOut(response.headers.get("retry-after"));
      }

      throw new Error("the workspace stayed busy");
    },
    folders: async () => {
      const { containers } = await workspace.listing.scopes();

      return containers;
    },
    file: async (id) => {
      try {
        return await workspace.files.get({ id });
      } catch (error) {
        if (isOrpcError(error) && error.code === NotFoundError.code) {
          return null;
        }

        throw error;
      }
    },
    listed: async (cursor) =>
      await workspace.listing.page({
        cursor,
        limit: LISTING_PAGE_MAX,
        scope: { kind: "all" },
        sort: "saved",
      }),
  } satisfies ExportCell;
};
