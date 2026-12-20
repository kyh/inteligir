import { quotePassage } from "./quote-passage.ts";

export interface ComposerState {
  readonly text: string;
  readonly threadId: string | null;
  readonly quoted: number;
}

export type ComposerEvent =
  | { readonly kind: "typed"; readonly text: string }
  | { readonly kind: "chose"; readonly threadId: string | null }
  | { readonly kind: "asked"; readonly passage: string }
  | { readonly kind: "sent"; readonly threadId: string };

export const COMPOSER_START: ComposerState = { quoted: 0, text: "", threadId: null };

export const composerAfter = (state: ComposerState, event: ComposerEvent) => {
  switch (event.kind) {
    case "typed": {
      return { ...state, quoted: 0, text: event.text } satisfies ComposerState;
    }

    case "chose": {
      return (
        state.threadId === event.threadId ? state : { ...state, threadId: event.threadId }
      ) satisfies ComposerState;
    }

    case "asked": {
      return {
        ...state,
        quoted: state.quoted + 1,
        text: quotePassage(state.text, event.passage),
      } satisfies ComposerState;
    }

    case "sent": {
      return { quoted: 0, text: "", threadId: event.threadId } satisfies ComposerState;
    }

    default: {
      throw new Error(`unexpected ${String(event satisfies never)}`);
    }
  }
};
