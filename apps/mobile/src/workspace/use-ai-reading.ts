import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "#/ui/needs-connection.ts";

/** The workspace's AI reading switch: null until this iPhone knows how it stands. */
export const useAiReading = () => {
  const { queries, reads } = useWorkspace();
  const queryClient = useQueryClient();
  const status = useQuery(reads.aiReading());
  const enabled = status.data?.enabled ?? null;

  const setEnabled = useMutation(
    queries.workspace.aiReading.setEnabled.mutationOptions({
      onError: (error) => {
        Alert.alert("Couldn't switch AI reading", refusalText(error, UNREACHABLE));
      },
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: queries.workspace.aiReading.key() });
      },
    }),
  );

  return {
    disabled: enabled === null || setEnabled.isPending,
    on: enabled === true,
    handleToggle: () => {
      if (enabled !== null && online()) {
        setEnabled.mutate({ enabled: !enabled });
      }
    },
  };
};
