import { useStore } from "zustand";

import { workspaceTitles } from "@repo/editor/host-io";

export const useWorkspaceTitles = () => useStore(workspaceTitles);

export const useTitleOf = (itemId: string) =>
  useStore(workspaceTitles, (state) => state?.byId.get(itemId) ?? null);

export const useTitlesHeld = () => useStore(workspaceTitles, (state) => state !== null);
