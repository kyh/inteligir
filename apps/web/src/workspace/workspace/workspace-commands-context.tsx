import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";

import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { workspaceGoes } from "../workspace-history.ts";
import { workspaceCommands } from "./workspace-commands.ts";
import type { WorkspaceCommands } from "./workspace-commands.ts";
import { useWorkspaceVerbs } from "./workspace-verbs.ts";

const WorkspaceCommandsContext = createContext<WorkspaceCommands | null>(null);

export const WorkspaceCommandsProvider = ({ children }: { children: ReactNode }) => {
  const { wire, frame } = usePageWorkspace();
  const queryClient = useQueryClient();
  const verbs = useWorkspaceVerbs();

  const commands = workspaceCommands({
    goes: workspaceGoes,
    queryClient,
    verbs,
    wire,
    frame,
  });

  return <WorkspaceCommandsContext value={commands}>{children}</WorkspaceCommandsContext>;
};

export const useWorkspaceCommands = () => {
  const commands = useContext(WorkspaceCommandsContext);

  if (commands === null) {
    throw new Error("useWorkspaceCommands must be used inside WorkspaceCommandsProvider");
  }

  return commands;
};
