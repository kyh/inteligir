import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { LinkTarget } from "@repo/editor/host-io";

interface FileBytes {
  readonly base64: string;
  readonly mediaType: string;
}

/** A note body's sync answer as it crosses into the page, its bytes in base64. */
type WireSynced =
  | {
      readonly kind: "synced" | "full" | "too-large" | "file-missing";
      readonly update: string;
      readonly vector: string;
    }
  | { readonly kind: "deleted" | "missing" };

export interface WorkspaceActions {
  readonly syncNote: (fileId: string, update: string, vector: string) => Promise<WireSynced>;
  readonly readFile: (fileId: string) => Promise<WorkspaceBlock[] | null>;
  readonly linkTargets: () => Promise<LinkTarget[]>;
  readonly readBlob: (sha: string) => Promise<FileBytes | null>;
  readonly keepBlob: (file: FileBytes) => Promise<{ sha: string }>;
  readonly createNote: (note: { title: string; blocks: WorkspaceBlock[] }) => Promise<string>;
  readonly openFile: (fileId: string) => void;
}
