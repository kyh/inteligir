// What a device hears back from syncing a note's body: the server's update and state vector,
// unless the note is gone or in Deleted.
export type NoteSynced =
  | {
      readonly kind: "synced" | "full" | "too-large" | "file-missing";
      readonly update: Uint8Array;
      readonly vector: Uint8Array;
    }
  | { readonly kind: "deleted" }
  | { readonly kind: "missing" };
