import { SIGN_IN_CODE_LENGTH } from "@repo/contract/account/account-schema";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Alert } from "react-native";

import { saidOf } from "#/login/login-store.ts";
import { online } from "#/ui/needs-connection.ts";
import { saidRefusal } from "#/ui/said-refusal.ts";
import { useWorkspace } from "./workspace-hooks.ts";

const ASKS = "Delete your account?";

/** Who is signed in, and deleting the account by a code mailed to that address. */
export const useAccount = () => {
  const { deleteAccount, email, sendCode } = useWorkspace();

  // the address is kept with the workspace's cache, and goes with it at sign-out
  const address = useQuery({ queryFn: email, queryKey: ["account-email"] }).data ?? null;

  const remove = useMutation({
    mutationFn: deleteAccount,
    onError: saidRefusal("Couldn't delete the account"),
  });

  const askCode = (sentTo: string) => {
    Alert.prompt(
      "Enter the code",
      `We sent a ${String(SIGN_IN_CODE_LENGTH)}-digit code to ${sentTo}. Entering it deletes everything for good.`,
      [
        { style: "cancel", text: "Cancel" },
        {
          onPress: (code?: string) => {
            remove.mutate((code ?? "").trim());
          },
          style: "destructive",
          text: "Delete everything",
        },
      ],
      "plain-text",
      "",
      "number-pad",
    );
  };

  const send = useMutation({
    mutationFn: sendCode,
    onSuccess: (answer, sentTo) => {
      if (answer.kind === "accepted") {
        askCode(sentTo);
      } else {
        Alert.alert("Couldn't send the code", saidOf(answer));
      }
    },
  });

  return {
    address,
    handleDelete: () => {
      if (address === null || !online()) {
        return;
      }

      Alert.alert(
        ASKS,
        `Your workspace, its files and your conversations with the agent are deleted from our cloud for good. To go on, we email a code to ${address}.`,
        [
          { style: "cancel", text: "Cancel" },
          {
            onPress: () => {
              send.mutate(address);
            },
            style: "destructive",
            text: "Email me a code",
          },
        ],
      );
    },
    deleting: send.isPending || remove.isPending,
  };
};
