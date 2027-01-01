import { refusalText } from "@repo/contract/client/orpc-error";
import { toast } from "@repo/ui/components/sonner";
import { useQueryClient } from "@tanstack/react-query";

import { orpc } from "#/orpc/browser.ts";

export const useVaultRefresh = () => {
  const queryClient = useQueryClient();

  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: orpc.vault.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.plugins.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.workflows.key() }),
    ]);
  };
};

/** What a button's change does after: the page reads again, or says why it couldn't be made. */
export const useVaultChange = (fallback: string) => {
  const refresh = useVaultRefresh();

  return {
    onError: (error: Error) => {
      toast.error(refusalText(error, fallback));
    },
    onSettled: refresh,
  };
};
