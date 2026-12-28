export interface ConfirmDialogState<Content> {
  open: boolean;
  confirming: boolean;
  /** Names the current dialog: each `open` takes the next one. */
  id: number;
  /** `null` until the first `open`. */
  content: Content | null;
}

export type ConfirmDialogEvent<Content> =
  | { type: "open"; content: Content }
  | { type: "confirm" }
  | { type: "settle"; id: number; ok: boolean }
  | { type: "dismiss" };

/**
 * The global confirm dialog: `open` → `confirm` (runs once; locks both buttons) → `settle` closes on
 * success or stays open for another try. `dismiss` (Cancel, Escape, backdrop) closes unless a
 * confirm is running. `open` replaces the content and drops a running confirm: its late `settle`
 * names the dialog it ran for, so it cannot close or unlock the new one. Content stays after closing
 * so the exit animation keeps its text.
 */
export const confirmDialogReducer = <Content>(
  state: ConfirmDialogState<Content>,
  event: ConfirmDialogEvent<Content>,
) => {
  switch (event.type) {
    case "open": {
      return { confirming: false, content: event.content, id: state.id + 1, open: true };
    }

    case "confirm": {
      return state.open && !state.confirming ? { ...state, confirming: true } : state;
    }

    case "settle": {
      return state.confirming && event.id === state.id
        ? { ...state, confirming: false, open: !event.ok }
        : state;
    }

    case "dismiss": {
      return state.open && !state.confirming ? { ...state, open: false } : state;
    }

    default: {
      return event satisfies never;
    }
  }
};
