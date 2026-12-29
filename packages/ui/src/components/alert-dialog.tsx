"use client";

import { useSyncExternalStore } from "react";

import { confirmDialogReducer } from "#/components/alert-dialog-machine.ts";
import type { ConfirmDialogEvent, ConfirmDialogState } from "#/components/alert-dialog-machine.ts";
import { Button } from "#/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog.tsx";

export interface ConfirmOptions {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The confirm button's label. Defaults to "Confirm". */
  confirmLabel?: React.ReactNode;
  /** Confirming deletes something for good, so its button is red. */
  destructive?: boolean;
  /** Runs on confirm. Resolving closes the dialog; throwing keeps it open for another try. */
  onConfirm: () => void | Promise<void>;
}

type Listener = () => void;

const listeners = new Set<Listener>();

const initialConfirmDialog: ConfirmDialogState<ConfirmOptions> = {
  confirming: false,
  content: null,
  id: 0,
  open: false,
};

const store = {
  dispatch: (event: ConfirmDialogEvent<ConfirmOptions>) => {
    const next = confirmDialogReducer(store.state, event);

    if (next === store.state) {
      return false;
    }

    store.state = next;

    for (const listener of listeners) {
      listener();
    }

    return true;
  },
  getSnapshot: () => store.state,
  state: initialConfirmDialog,
  subscribe: (listener: Listener) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },
};

const confirm = async () => {
  const { content, id } = store.state;

  if (content === null || !store.dispatch({ type: "confirm" })) {
    return;
  }

  let ok = true;

  try {
    await content.onConfirm();
  } catch {
    ok = false;
  }

  store.dispatch({ id, ok, type: "settle" });
};

const dismiss = () => {
  store.dispatch({ type: "dismiss" });
};

/**
 * Imperative confirm dialog: `alertDialog.confirm({ title, onConfirm })` from anywhere; render
 * `<GlobalAlertDialog />` once at the root. Report errors from `onConfirm` yourself (a mutation's
 * `onError`); the dialog only decides whether to close.
 */
export const alertDialog = {
  confirm: (options: ConfirmOptions) => {
    store.dispatch({ content: options, type: "open" });
  },
};

export const GlobalAlertDialog = () => {
  const { open, confirming, content } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          dismiss();
        }
      }}
    >
      <DialogContent role="alertdialog" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{content?.title}</DialogTitle>
          {content?.description === undefined ? null : (
            <DialogDescription>{content.description}</DialogDescription>
          )}
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={dismiss} disabled={confirming}>
            Cancel
          </Button>
          <Button
            variant={content?.destructive === true ? "destructive" : "primary"}
            onClick={() => {
              void confirm();
            }}
            loading={confirming}
          >
            {content?.confirmLabel ?? "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
