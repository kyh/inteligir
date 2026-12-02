import type { ReactNode } from "react";

export interface ConfirmOptions {
  title: ReactNode;
  body?: ReactNode;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  destructive?: boolean;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

interface ConfirmSnapshot {
  pending: PendingConfirm | null;
  options: ConfirmOptions | null;
}

type Listener = () => void;

interface ConfirmStore {
  snapshot: ConfirmSnapshot;
  listeners: Set<Listener>;
  subscribe: (listener: Listener) => () => void;
  getSnapshot: () => ConfirmSnapshot;
  set: (pending: PendingConfirm | null) => void;
}

export const confirmStore: ConfirmStore = {
  getSnapshot() {
    return confirmStore.snapshot;
  },
  listeners: new Set<Listener>(),
  set(pending: PendingConfirm | null) {
    confirmStore.snapshot = {
      options: pending?.options ?? confirmStore.snapshot.options,
      pending,
    };

    for (const listener of confirmStore.listeners) {
      listener();
    }
  },
  snapshot: { options: null, pending: null },
  subscribe(listener: Listener) {
    confirmStore.listeners.add(listener);

    return (() => {
      confirmStore.listeners.delete(listener);
    }) satisfies () => void;
  },
};

export const confirm = async (options: ConfirmOptions) =>
  // oxlint-disable-next-line promise/avoid-new -- the answer arrives from a click on the mounted host, so there is no upstream promise to return
  await new Promise<boolean>((resolve) => {
    confirmStore.getSnapshot().pending?.resolve(false);
    confirmStore.set({ options, resolve });
  });
