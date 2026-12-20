import type { agentViewContextSchema } from "@repo/contract/workspace/workspace-wire";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import { WORKSPACE_SELECTION_MAX } from "@repo/contract/workspace-scope";
import type { z } from "zod";

export type AgentViewContext = z.infer<typeof agentViewContextSchema>;

type WorkspaceViewContext = Extract<AgentViewContext, { surface: "workspace" }>;

interface SendInput {
  text: string;
  threadId?: string;
  timeZone?: string;
  viewContext?: AgentViewContext;
}

export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const viewContextOf = (screen: {
  readonly openFile: string | null;
  readonly scope: WorkspaceScope;
  readonly kind: NonNullable<WorkspaceViewContext["kinds"]>[number] | null;
  readonly selected: { readonly count: number; readonly ids: readonly string[] };
}) => {
  if (screen.openFile !== null) {
    return { fileId: screen.openFile, surface: "file" } satisfies AgentViewContext | undefined;
  }

  if (screen.scope.kind === "deleted") {
    return;
  }

  const workspace: WorkspaceViewContext = {
    fileIds: screen.selected.ids.slice(0, WORKSPACE_SELECTION_MAX),
    scope: screen.scope,
    selected: screen.selected.count,
    surface: "workspace",
  };

  if (screen.kind !== null) {
    workspace.kinds = [screen.kind];
  }

  return workspace;
};

export const sendInput = (composer: {
  readonly text: string;
  readonly threadId: string | null;
  readonly timeZone: string;
  readonly viewContext: AgentViewContext | undefined;
}) => {
  const text = composer.text.trim();

  if (text === "") {
    return null;
  }

  const input: SendInput = { text };

  if (composer.timeZone !== "") {
    input.timeZone = composer.timeZone;
  }

  if (composer.threadId !== null) {
    input.threadId = composer.threadId;
  }

  if (composer.viewContext !== undefined) {
    input.viewContext = composer.viewContext;
  }

  return input;
};

export const composerPlaceholder = (threadId: string | null) =>
  threadId === null ? "Ask the agent…" : "Reply…";
