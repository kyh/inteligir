import type { InferClientInputs, InferClientOutputs } from "@orpc/client";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { useIsMutating } from "@tanstack/react-query";

type UndoPress = InferClientInputs<V1Client>["workspace"]["agent"]["undo"];

type Undone = InferClientOutputs<V1Client>["workspace"]["agent"]["undo"];

export const UNDO_SCOPE = { id: "undo" };

export const useUndoWaits = () =>
  useIsMutating({ predicate: ({ options }) => options.scope?.id === UNDO_SCOPE.id }) > 0;

export const undoToEnd = async (client: V1Client, press: UndoPress) => {
  const batches: Undone[] = [];
  let ask = press;

  for (;;) {
    const batch = await client.workspace.agent.undo(ask);
    batches.push(batch);

    if (batch.next === null) {
      return {
        kept: batches.flatMap((one) => one.kept),
        next: null,
        refused: batches.flatMap((one) => one.refused),
        reverted: batches.flatMap((one) => one.reverted),
      } satisfies Undone;
    }

    ask = { before: batch.next, threadId: press.threadId };
  }
};
