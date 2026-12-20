import { blankFileFields } from "../workspace/file-makes.ts";
import type { WorkspaceFileFields } from "../workspace/workspace-file.ts";
import type { WorkspaceBlock } from "../workspace/workspace-nodes.ts";

export const noteFixture = (overrides: Partial<WorkspaceFileFields> = {}) =>
  ({
    ...blankFileFields(1_700_000_000_000),
    title: "A note",
    ...overrides,
  }) satisfies WorkspaceFileFields;

export const paragraph = (id: string, text: string) =>
  ({
    children: [{ text }],
    id,
    type: "p",
  }) satisfies WorkspaceBlock;

export const pillParagraph = (id: string, source: string, display: string) =>
  ({
    children: [{ children: [{ text: "" }], display, source, type: "formulaPill" }],
    id,
    type: "p",
  }) satisfies WorkspaceBlock;
