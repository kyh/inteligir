import type { Trigger, WorkflowStep } from "@repo/contract/workflows/workflow-graph";
import type { Deed, RunState } from "@repo/contract/workflows/workflows-schema";

/** What a workflow waits for, in words. */
export const TRIGGER_WORDS: Readonly<Record<Trigger, string>> = {
  page: "A page you save",
  raindrop: "A new bookmark in Raindrop",
  webhook: "Something a webhook sends",
  x: "A new bookmark on X",
};

/** What each kind of step is called. */
export const KIND_WORDS: Readonly<Record<WorkflowStep["kind"], string>> = {
  ask: "Ask",
  do: "Do",
  when: "When",
  words: "Look for words",
};

export const STATE_WORDS: Readonly<Record<RunState, string>> = {
  done: "Done",
  failed: "Failed",
  running: "Running",
  undone: "Undone",
  waiting: "Starting",
};

/** What a step says it does, or nothing while it isn't filled in. */
export const stepWords = (step: WorkflowStep) => {
  switch (step.kind) {
    case "when": {
      return TRIGGER_WORDS[step.source];
    }

    case "words": {
      return step.words.join(", ");
    }

    case "ask": {
      return step.question.trim();
    }

    case "do": {
      return step.order.trim();
    }

    default: {
      return step satisfies never;
    }
  }
};

const DID = { changed: "Changed", made: "Made", removed: "Removed" } as const;

const WOULD = { changed: "Would change", made: "Would make", removed: "Would remove" } as const;

/** What was done to a note, or would be in a trial. */
export const deedWords = ({ did, path, to }: Deed, isTrial: boolean) => {
  if (did === "moved") {
    return `${isTrial ? "Would move" : "Moved"} ${path} to ${to ?? ""}`;
  }

  return `${(isTrial ? WOULD : DID)[did]} ${path}`;
};
