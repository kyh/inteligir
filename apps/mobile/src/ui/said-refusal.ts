import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { Alert } from "react-native";

/** Says why a write was refused, under what couldn't be done. */
export const saidRefusal = (title: string) => (error: Error) => {
  Alert.alert(title, refusalText(error, UNREACHABLE));
};
