import { deferBackgroundWith } from "@repo/service/background";
import { after } from "next/server";

export const register = () => {
  deferBackgroundWith(after);
};
