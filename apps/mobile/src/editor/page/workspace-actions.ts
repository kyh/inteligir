import type { UnsentNote } from "@repo/contract/workspace/unsent-note";
import type { HeldNote, NoteSave, NoteSaved } from "@repo/contract/workspace/held-note";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { LinkTarget, NoteStanding } from "@repo/editor/host-io";

interface FileBytes {
  readonly base64: string;
  readonly mediaType: string;
}

export interface WorkspaceActions {
  readonly readNote: (fileId: string) => Promise<HeldNote | null>;
  readonly saveNote: (save: NoteSave) => Promise<NoteSaved>;
  readonly noteStanding: (fileId: string) => Promise<NoteStanding | null>;
  readonly readFile: (fileId: string) => Promise<WorkspaceBlock[] | null>;
  readonly linkTargets: () => Promise<LinkTarget[]>;
  readonly readBlob: (sha: string) => Promise<FileBytes | null>;
  readonly keepBlob: (file: FileBytes) => Promise<{ sha: string }>;
  readonly createNote: (note: { title: string; blocks: WorkspaceBlock[] }) => Promise<string>;
  readonly openFile: (fileId: string) => void;
  readonly keepUnsent: (fileId: string, note: UnsentNote | null) => Promise<void>;
}
