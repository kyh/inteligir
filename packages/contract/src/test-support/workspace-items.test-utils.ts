import { blankItemFields } from "../workspace/item-makes.ts";
import type { WorkspaceItemFields } from "../workspace/workspace-item.ts";
import type { WorkspaceBlock } from "../workspace/workspace-nodes.ts";

export const noteFixture = (overrides: Partial<WorkspaceItemFields> = {}) =>
  ({
    ...blankItemFields(1_700_000_000_000),
    title: "A note",
    ...overrides,
  }) satisfies WorkspaceItemFields;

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
