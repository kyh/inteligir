const PREFIX = "inteligir:unsynced-note:";

/** Keeps which notes hold typing only this browser has, one key a note, so tabs don't overwrite each other. */
export const markUnsyncedNote = (fileId: string, holds: boolean) => {
  if (holds) {
    window.localStorage.setItem(`${PREFIX}${fileId}`, "");
  } else {
    window.localStorage.removeItem(`${PREFIX}${fileId}`);
  }
};

export const unsyncedNotes = () =>
  Object.keys(window.localStorage).flatMap((key) =>
    key.startsWith(PREFIX) ? [key.slice(PREFIX.length)] : [],
  );

export const forgetUnsyncedNotes = () => {
  for (const fileId of unsyncedNotes()) {
    markUnsyncedNote(fileId, false);
  }
};
