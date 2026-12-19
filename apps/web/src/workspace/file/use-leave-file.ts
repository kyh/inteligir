import { confirm } from "@repo/ui/lib/confirm";
import { useEffect } from "react";

import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { guardLeaves } from "../workspace-history.ts";
import { leaveFile, unloadAsks } from "./leave-file.ts";

export const useLeaveFile = () => {
  const { session, frame } = usePageWorkspace();
  useEffect(() => {
    const openNote = () => frame.store.getState().openNote;

    const asksOnUnload = (event: BeforeUnloadEvent) => {
      if (unloadAsks(openNote(), session.get())) {
        event.preventDefault();
      }
    };

    window.addEventListener("beforeunload", asksOnUnload);

    const release = guardLeaves({
      holdsWork: () => openNote()?.unsaved() === true,
      mayLeave: async () => await leaveFile(openNote(), confirm),
    });

    return () => {
      window.removeEventListener("beforeunload", asksOnUnload);
      release();
    };
  }, [session, frame]);
};
