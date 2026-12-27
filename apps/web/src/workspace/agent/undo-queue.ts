import { useIsMutating } from "@tanstack/react-query";

export const UNDO_SCOPE = { id: "undo" };

export const useUndoWaits = () =>
  useIsMutating({ predicate: ({ options }) => options.scope?.id === UNDO_SCOPE.id }) > 0;
