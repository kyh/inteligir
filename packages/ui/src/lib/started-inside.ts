import type { SyntheticEvent } from "react";

export const startedInside = (event: SyntheticEvent) =>
  event.target instanceof Node && event.currentTarget.contains(event.target);
