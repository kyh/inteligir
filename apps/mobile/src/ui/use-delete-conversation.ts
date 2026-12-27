import { DELETE_CONVERSATION_ASKS, DELETE_CONVERSATION_BODY } from "@repo/client/thread-entries";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";

import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "./needs-connection.ts";
import { saidRefusal } from "./said-refusal.ts";

/** Asks, then deletes a conversation from every device. */
export const useDeleteConversation = () => {
  const { queries } = useWorkspace();
  const queryClient = useQueryClient();

  const { mutate } = useMutation(
    queries.workspace.agent.delete.mutationOptions({
      onError: saidRefusal("Couldn't delete the conversation"),
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: queries.workspace.agent.list.key() });
      },
    }),
  );

  return (threadId: string, onDeleted?: () => void) => {
    if (!online()) {
      return;
    }

    Alert.alert(DELETE_CONVERSATION_ASKS, DELETE_CONVERSATION_BODY, [
      { style: "cancel", text: "Cancel" },
      {
        onPress: () => {
          mutate({ threadId }, { onSuccess: onDeleted });
        },
        style: "destructive",
        text: "Delete",
      },
    ]);
  };
};
