import type { WaitsFor } from "@repo/contract/rpc/call-outcome";

import type { Outcome, OutcomeReason } from "./messages.ts";

interface OutcomeLine {
  readonly text: string;
  readonly signIn: boolean;
}

const REFUSAL_COPY = {
  "not-connected": { signIn: true, text: "Sign in to Inteligir to save" },
  "signed-out": { signIn: true, text: "Sign in to Inteligir again to save" },
  "unsupported-page": { signIn: false, text: "Inteligir can't save this kind of page" },
  "update-extension": { signIn: false, text: "Update this extension to save" },
  "too-large": { signIn: false, text: "This is too large to save" },
  "needs-connection": { signIn: false, text: "Saving this picture needs a connection" },
  "no-capture": { signIn: false, text: "Couldn't capture this page" },
  failed: { signIn: false, text: "Couldn't save this page" },
} satisfies Record<OutcomeReason, OutcomeLine>;

export const NO_FOLDER_LABEL = "No folder";
export const WORKSPACE = "your workspace";
const ALREADY_SAVED = "Already in your workspace";
const ALREADY_SAVED_UNFILED = "Already in your workspace, but its folder didn't change";

const WAITING_COPY = {
  connection: { signIn: false, text: "Saved when you're back online" },
  "sign-in": { signIn: true, text: "Saved once you sign in to Inteligir again" },
  update: { signIn: false, text: "Saved once this extension updates" },
} satisfies Record<WaitsFor, OutcomeLine>;

export const outcomeLine = (outcome: Outcome, place: string = WORKSPACE) => {
  switch (outcome.kind) {
    case "saved": {
      if (outcome.created) {
        return { signIn: false, text: `Saved to ${place}` } satisfies OutcomeLine;
      }

      return {
        signIn: false,
        text: outcome.filingMissed ? ALREADY_SAVED_UNFILED : ALREADY_SAVED,
      } satisfies OutcomeLine;
    }

    case "queued": {
      return WAITING_COPY[outcome.waitsFor];
    }

    case "refused": {
      return (
        outcome.reason === "workspace"
          ? { signIn: false, text: outcome.message }
          : REFUSAL_COPY[outcome.reason]
      ) satisfies OutcomeLine;
    }

    default: {
      throw new Error(`unexpected ${String(outcome satisfies never)}`);
    }
  }
};
