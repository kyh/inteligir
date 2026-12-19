import { followNoteEdits } from "@repo/client/agent-note-holds";
import type { OpenNote } from "@repo/editor/file/file-editor";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { usePageWorkspace } from "../cloud/workspace-context.tsx";

export const useAgentHolds = (note: OpenNote | null) => {
  const queryClient = useQueryClient();
  const { wire } = usePageWorkspace();
  useEffect(() => {
    if (note === null) {
      return;
    }

    return followNoteEdits(
      queryClient.getQueryCache(),
      wire.orpc.workspace.agent.events.key(),
      ({ callId, fileId, phase }) => {
        if (fileId !== note.fileId) {
          return;
        }

        if (phase === "started") {
          note.agentEditing(callId);
        } else {
          note.agentEdited(callId);
        }
      },
    );
  }, [note, queryClient, wire]);
};
