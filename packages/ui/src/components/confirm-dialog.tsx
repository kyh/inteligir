"use client";

import * as React from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";

import { Button } from "@repo/ui/components/button";
import { DialogCard, renderDialogBackdrop } from "@repo/ui/components/dialog";
import { confirmStore } from "@repo/ui/lib/confirm";
import { PopupOpen, PopupPresence } from "@repo/ui/lib/popup-presence";

export const ConfirmDialogHost = () => {
  const { pending, options } = React.useSyncExternalStore(
    confirmStore.subscribe,
    confirmStore.getSnapshot,
    confirmStore.getSnapshot,
  );

  const cancelButtonRef = React.useRef<HTMLButtonElement>(null);
  const confirmButtonRef = React.useRef<HTMLButtonElement>(null);
  const destructive = options?.destructive === true;

  const settle = (confirmed: boolean) => {
    pending?.resolve(confirmed);
    confirmStore.set(null);
  };

  const open = pending !== null;

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          settle(false);
        }
      }}
    >
      <PopupOpen open={open}>
        <PopupPresence>
          <AlertDialog.Portal keepMounted>
            <AlertDialog.Backdrop render={renderDialogBackdrop} />
            <AlertDialog.Popup
              initialFocus={destructive ? cancelButtonRef : confirmButtonRef}
              render={(popupProps) => (
                <DialogCard popupProps={popupProps} className="grid w-full max-w-xs gap-6" />
              )}
            >
              <AlertDialog.Title className="text-center font-heading text-title font-semibold">
                {options?.title}
              </AlertDialog.Title>
              {options?.body !== undefined && (
                <AlertDialog.Description className="text-subtitle text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground">
                  {options.body}
                </AlertDialog.Description>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  ref={cancelButtonRef}
                  variant="secondary"
                  onClick={() => {
                    settle(false);
                  }}
                >
                  {options?.cancelLabel ?? "Cancel"}
                </Button>
                <Button
                  ref={confirmButtonRef}
                  variant={destructive ? "destructive" : "primary"}
                  onClick={() => {
                    settle(true);
                  }}
                >
                  {options?.confirmLabel ?? "Confirm"}
                </Button>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </PopupPresence>
      </PopupOpen>
    </AlertDialog.Root>
  );
};
