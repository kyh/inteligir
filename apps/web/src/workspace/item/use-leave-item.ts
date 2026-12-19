import { confirm } from "@repo/ui/lib/confirm";
import { useEffect } from "react";

import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { guardLeaves } from "../workspace-history.ts";
import { leaveItem, unloadAsks } from "./leave-item.ts";

export const useLeaveItem = () => {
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
      mayLeave: async () => await leaveItem(openNote(), confirm),
    });

    return () => {
      window.removeEventListener("beforeunload", asksOnUnload);
      release();
    };
  }, [session, frame]);
};
