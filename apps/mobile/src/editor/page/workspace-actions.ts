import type { UnsentNote } from "@repo/contract/workspace/unsent-note";
import type { HeldNote, NoteSave, NoteSaved } from "@repo/contract/workspace/held-note";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { LinkTarget, NoteStanding } from "@repo/editor/host-io";

interface FileBytes {
  readonly base64: string;
  readonly mediaType: string;
}

export interface WorkspaceActions {
  readonly readNote: (itemId: string) => Promise<HeldNote | null>;
  readonly saveNote: (save: NoteSave) => Promise<NoteSaved>;
  readonly noteStanding: (itemId: string) => Promise<NoteStanding | null>;
  readonly readItem: (itemId: string) => Promise<WorkspaceBlock[] | null>;
  readonly linkTargets: () => Promise<LinkTarget[]>;
  readonly readFile: (sha: string) => Promise<FileBytes | null>;
  readonly keepFile: (file: FileBytes) => Promise<{ sha: string }>;
  readonly createNote: (note: { title: string; blocks: WorkspaceBlock[] }) => Promise<string>;
  readonly openItem: (itemId: string) => void;
  readonly keepUnsent: (itemId: string, note: UnsentNote | null) => Promise<void>;
}
