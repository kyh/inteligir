import type { BodyBlock } from "./derive-file.ts";

/**
 * A note body's Yjs document, kept as its encoded state. The editor package implements it; the
 * contract only names it, so the server and the fake workspace merge bodies the same way.
 */
export interface BodyDocs {
  /** The held document, seeded from the blocks when there is none, and the update merged in. */
  readonly merge: (
    held: Uint8Array | null,
    blocks: readonly BodyBlock[],
    update: Uint8Array,
  ) => {
    readonly held: Uint8Array;
    readonly merged: {
      readonly state: Uint8Array;
      // Null when a block grew past what one block holds, which the store would drop.
      readonly blocks: readonly BodyBlock[] | null;
    } | null;
  };
  /** Blocks written outside the document laid onto it. */
  readonly lay: (held: Uint8Array, blocks: readonly BodyBlock[]) => Uint8Array;
  /** What a device holding `vector` lacks, and the document's own vector. */
  readonly reply: (
    state: Uint8Array,
    vector: Uint8Array,
  ) => { readonly update: Uint8Array; readonly vector: Uint8Array };
}
