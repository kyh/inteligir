import type { OpenNote } from "@repo/editor/item/item-editor";
import { confirm } from "@repo/ui/lib/confirm";
import { useEffect } from "react";
import type { RefObject } from "react";

import { usePageLibrary } from "../cloud/library-context.tsx";
import { guardLeaves } from "../library-history.ts";
import { leaveItem, unloadAsks } from "./leave-item.ts";

export const useLeaveItem = (note: RefObject<OpenNote | null>) => {
  const { session } = usePageLibrary();
  useEffect(() => {
    const asksOnUnload = (event: BeforeUnloadEvent) => {
      if (unloadAsks(note.current, session.get())) {
        event.preventDefault();
      }
    };

    window.addEventListener("beforeunload", asksOnUnload);

    const release = guardLeaves({
      holdsWork: () => note.current?.unsaved() === true,
      mayLeave: async () => await leaveItem(note.current, confirm),
    });

    return () => {
      window.removeEventListener("beforeunload", asksOnUnload);
      release();
    };
  }, [note, session]);
};
