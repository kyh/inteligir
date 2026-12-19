import { useSyncExternalStore } from "react";

// Which open note is being presented, so a host's button can start what the note's editor draws.
let presented: string | null = null;
const listeners = new Set<() => void>();

const tell = () => {
  for (const listener of listeners) {
    listener();
  }
};

export const startPresenting = (fileId: string) => {
  presented = fileId;
  tell();
};

export const stopPresenting = () => {
  presented = null;
  tell();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const usePresenting = (fileId: string) =>
  useSyncExternalStore(
    subscribe,
    () => presented === fileId,
    () => false,
  );
