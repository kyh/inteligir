import type { InferClientInputs, InferClientOutputs } from "@orpc/client";
import type { V1Client } from "@repo/contract/rpc/v1-contract";

type UndoPress = InferClientInputs<V1Client>["workspace"]["agent"]["undo"];

type Undone = InferClientOutputs<V1Client>["workspace"]["agent"]["undo"];

interface UndoAnswer {
  readonly kept: readonly string[];
  readonly refused: readonly string[];
  readonly reverted: readonly string[];
}

const NOTHING_LEFT = "There's nothing left to undo.";

const NOTHING_UNDONE =
  "Nothing was undone. Changes made since were kept where they overlapped, so you can undo this again.";

export const undoSentence = (answer: UndoAnswer) => {
  if (answer.refused.length > 0) {
    return "Partly undone. Some files couldn't come back yet, so you can undo this again.";
  }

  if (answer.kept.length === 0) {
    return answer.reverted.length === 0 ? NOTHING_LEFT : "Undone.";
  }

  return answer.reverted.length === 0
    ? NOTHING_UNDONE
    : "Undone, but changes made since were kept where they overlapped.";
};

/** Whether an undo took nothing back, so it reads as a notice rather than a success. */
export const undoneNothing = (answer: UndoAnswer) =>
  answer.refused.length === 0 && answer.reverted.length === 0;

/** Undoes a turn, or a whole conversation however many calls it takes, and answers the whole once. */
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
