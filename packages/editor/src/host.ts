import { useStore } from "zustand";

import { workspaceTitles } from "@repo/editor/host-io";

export const useWorkspaceTitles = () => useStore(workspaceTitles);

export const useTitleOf = (fileId: string) =>
  useStore(workspaceTitles, (state) => state?.byId.get(fileId) ?? null);

export const useTitlesHeld = () => useStore(workspaceTitles, (state) => state !== null);
