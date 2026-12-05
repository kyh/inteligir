import { confirm } from "@repo/ui/lib/confirm";
import { useEffect } from "react";

import { usePageLibrary } from "../cloud/library-context.tsx";
import { guardLeaves } from "../library-history.ts";
import { leaveItem, unloadAsks } from "./leave-item.ts";

export const useLeaveItem = () => {
  const { session, workspace } = usePageLibrary();
  useEffect(() => {
    const openNote = () => workspace.store.getState().openNote;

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
  }, [session, workspace]);
};
