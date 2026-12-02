import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";

import { usePageLibrary } from "../cloud/library-context.tsx";
import { libraryGoes } from "../library-history.ts";
import { libraryCommands } from "./library-commands.ts";
import type { LibraryCommands } from "./library-commands.ts";
import { useLibraryVerbs } from "./library-verbs.ts";

export const LibraryCommandsContext = createContext<LibraryCommands | null>(null);

export const LibraryCommandsProvider = ({ children }: { children: ReactNode }) => {
  const { wire, workspace } = usePageLibrary();
  const queryClient = useQueryClient();
  const verbs = useLibraryVerbs();

  const commands = libraryCommands({
    goes: libraryGoes,
    queryClient,
    verbs,
    wire,
    workspace,
  });

  return <LibraryCommandsContext value={commands}>{children}</LibraryCommandsContext>;
};

export const useLibraryCommands = () => {
  const commands = useContext(LibraryCommandsContext);

  if (commands === null) {
    throw new Error("useLibraryCommands must be used inside LibraryCommandsProvider");
  }

  return commands;
};
