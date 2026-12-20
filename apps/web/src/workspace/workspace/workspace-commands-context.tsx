import { useQueryClient } from "@tanstack/react-query";
import { findFiles } from "@repo/client/find-files";
import { ViewEmbedProvider } from "@repo/editor/view-embed";
import { ViewHostProvider } from "@repo/views/view-host";
import type { ViewHost } from "@repo/views/view-host";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";

import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { workspaceGoes } from "../workspace-history.ts";
import { workspaceCommands } from "./workspace-commands.ts";
import type { WorkspaceCommands } from "./workspace-commands.ts";
import { useWorkspaceVerbs } from "./workspace-verbs.ts";
import { fileUrl } from "../cloud/workspace-files.ts";
import { coverOf } from "./file-labels.ts";
import { ViewEmbed } from "../views/view-embed.tsx";

const drawView = (viewId: string) => <ViewEmbed viewId={viewId} />;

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

  const host = {
    changeView: commands.changeView,
    findFiles: async (words, folderId) => await findFiles(wire.client, words, folderId),
    coverUrl: (file) => {
      const cover = coverOf(file);

      return cover === null ? null : fileUrl(cover);
    },
    newNoteIn: commands.newNoteIn,
    openFile: commands.openFile,
    removeProperty: commands.removeProperty,
    removeView: commands.removeView,
    renameProperty: commands.renameProperty,
    renameView: commands.renameView,
    retypeProperty: commands.retypeProperty,
    saveProperty: commands.saveProperty,
    setProperty: commands.setProperty,
  } satisfies ViewHost;

  return (
    <WorkspaceCommandsContext value={commands}>
      <ViewHostProvider host={host}>
        <ViewEmbedProvider draw={drawView}>{children}</ViewEmbedProvider>
      </ViewHostProvider>
    </WorkspaceCommandsContext>
  );
};

export const useWorkspaceCommands = () => {
  const commands = useContext(WorkspaceCommandsContext);

  if (commands === null) {
    throw new Error("useWorkspaceCommands must be used inside WorkspaceCommandsProvider");
  }

  return commands;
};
