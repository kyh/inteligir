import { sharedFailure, uploadBlob, v1Client } from "@repo/contract/rpc/call-outcome";
import type { SessionEnd, V1Transport } from "@repo/contract/rpc/call-outcome";
import { fileSha } from "@repo/contract/workspace/file-sha";
import { isOrpcError, QuotaError } from "@repo/contract/rpc/v1-errors";

import { ImportStoppedError, WORKSPACE_FULL } from "./import-writes.ts";
import type { ImportWorkspace } from "./import-writes.ts";

export const importWorkspaceOver = (
  transport: V1Transport,
  onSessionEnd: (end: SessionEnd) => void,
) => {
  const client = v1Client(transport, onSessionEnd);

  return {
    keep: async (bytes, mime) => {
      const sha = fileSha(bytes);

      try {
        await uploadBlob(transport, { bytes, mime, sha }, onSessionEnd);
      } catch (error) {
        if (isOrpcError(error) && error.code === QuotaError.code) {
          throw new ImportStoppedError(WORKSPACE_FULL);
        }

        if (error instanceof Error && sharedFailure(error) === null) {
          return null;
        }

        throw error;
      }

      return sha;
    },
    write: async (files) => {
      try {
        return await client.workspace.imports.write({ files: [...files] });
      } catch (error) {
        if (isOrpcError(error) && error.code === QuotaError.code) {
          throw new ImportStoppedError(WORKSPACE_FULL);
        }

        throw error;
      }
    },
    named: async (shas) => await client.workspace.imports.named({ shas: [...shas] }),
    settle: async (notes) => {
      const settled = await client.workspace.imports.settle({ notes: [...notes] });

      return settled.notes;
    },
  } satisfies ImportWorkspace;
};
