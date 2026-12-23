import { SIGN_OUT_ASKS, waitingWorkText } from "@repo/client/waiting-work";
import { Alert } from "react-native";
import type { AppRuntime, LogoutOutcome } from "./compose-runtime.ts";

const saidIfFailed = (outcome: LogoutOutcome) => {
  if (outcome.kind === "failed") {
    Alert.alert("Couldn't sign out", outcome.message);
  }
};

export const confirmSignOut = async (runtime: Pick<AppRuntime, "logout">) => {
  const outcome = await runtime.logout();

  if (outcome.kind !== "waiting") {
    saidIfFailed(outcome);

    return;
  }

  Alert.alert(SIGN_OUT_ASKS, waitingWorkText(outcome.work), [
    { style: "cancel", text: "Cancel" },
    {
      onPress: () => {
        void (async () => {
          saidIfFailed(await runtime.logout({ discardWaiting: true }));
        })();
      },
      style: "destructive",
      text: "Discard and sign out",
    },
  ]);
};
