import { confirm } from "@repo/ui/lib/confirm";
import { useEffect } from "react";

import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { guardLeaves } from "../workspace-history.ts";
import { leaveFile } from "./leave-file.ts";

export const useLeaveFile = () => {
  const { frame } = usePageWorkspace();
  useEffect(() => {
    const openNote = () => frame.store.getState().openNote;

    return guardLeaves({
      holdsWork: () => openNote()?.unsaved() === true,
      mayLeave: async () => await leaveFile(openNote(), confirm),
    });
  }, [frame]);
};
