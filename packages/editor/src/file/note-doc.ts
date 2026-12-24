import * as Y from "yjs";

import type { NoteSynced } from "@repo/contract/workspace/held-note";

import { applyToDoc, bodyRootOf, layBlocksOnDoc } from "@repo/editor/headless/body/body-doc";
import type { KeptDoc, NoteHost, UnsyncedMark } from "@repo/editor/host-io";

export const SYNC_PAUSE_MS = 1000;
const SYNC_MAX_WAIT_MS = 5000;
const RETRY_MS = [1000, 2000, 5000, 10_000, 30_000];
const EMPTY_UPDATE = Y.encodeStateAsUpdate(new Y.Doc());

export type NoteNotice = "deleted" | "offline" | "full" | "too-large" | "file-missing";

export const takesNoEdit = (notice: NoteNotice | null) => notice === "deleted";

export type NoteView =
  | { readonly kind: "opening"; readonly stalled: boolean }
  | { readonly kind: "missing" }
  | { readonly kind: "open"; readonly notice: NoteNotice | null };

// Updates the server sent: applying them is not an edit to send back.
const FROM_SERVER = Symbol("from the server");

// A snapshot rather than a state vector, which a deletion alone doesn't move.
const isSaved = (doc: Y.Doc, saved: Uint8Array | null) =>
  Y.equalSnapshots(saved === null ? Y.emptySnapshot : Y.decodeSnapshot(saved), Y.snapshot(doc));

/**
 * One open note's body: a Yjs document kept on the device and synced with the server. Typing
 * merges with every other device and the agent, so nothing is refused as stale; a body the store
 * refuses (too long, a file it never got) stays on the device until the next change fixes it.
 */
export class NoteDoc {
  readonly fileId: string;
  readonly doc = new Y.Doc();
  private readonly host: NoteHost;
  private readonly listeners = new Set<() => void>();
  private readonly stops: (() => void)[] = [];
  private readonly filesKeeping = new Set<Promise<void>>();
  private current: NoteView = { kind: "opening", stalled: false };
  // What the server holds, as its state vector: null until the first answer.
  private serverVector: Uint8Array | null = null;
  private refused: NoteNotice | null = null;
  // Local changes made, and how many of them the server has taken.
  private edits = 0;
  private taken = 0;
  private kept: KeptDoc | null = null;
  private mark: UnsyncedMark | null = null;
  private offline = false;
  private running: Promise<void> | null = null;
  private again = false;
  private dirtySince: number | null = null;
  private failures = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private closed = false;
  // Counts starts: React's development mode starts, closes and starts the same note again.
  private starts = 0;

  constructor(fileId: string, host: NoteHost) {
    this.fileId = fileId;
    this.host = host;
  }

  readonly view = () => this.current;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);

    return (() => {
      this.listeners.delete(listener);
    }) satisfies () => void;
  };

  readonly start = async () => {
    this.starts += 1;
    const started = this.starts;
    this.closed = false;
    const { reach } = this.host;
    this.offline = !reach.get();

    this.stops.push(
      reach.subscribe(() => {
        this.reached(reach.get());
      }),
      this.host.follow(this.fileId, () => {
        void this.sync();
      }),
    );

    this.mark = this.host.unsynced(this.fileId);
    const kept = this.host.keep(this.fileId, this.doc);
    this.kept = kept;
    this.stops.push(kept.stop);
    const saved = await kept.loaded;

    if (this.closed || started !== this.starts) {
      return;
    }

    // An earlier visit left typing the server never took, so it counts as this visit's.
    if (!isSaved(this.doc, saved)) {
      this.edits += 1;
      this.mark?.typed();
    }

    // Listening only once the device's copy has loaded, so loading it is not an edit.
    const edited = (_update: Uint8Array, origin: symbol | null) => {
      if (origin !== FROM_SERVER) {
        this.edits += 1;
        this.mark?.typed();
        this.edited();
      }
    };

    this.doc.on("update", edited);
    this.stops.push(() => {
      this.doc.off("update", edited);
    });

    if (this.holdsBody() || this.host.making(this.fileId)) {
      this.openMade();
      this.show({ kind: "open", notice: this.notice() });
    }

    await this.sync();

    if (this.current.kind === "opening") {
      this.show({ kind: "opening", stalled: true });
    }
  };

  readonly close = () => {
    this.closed = true;
    clearTimeout(this.timer);

    for (const stop of this.stops.splice(0)) {
      stop();
    }
  };

  /** Sends what the server lacks now, and answers whether it holds everything typed. */
  readonly holds = async () => {
    clearTimeout(this.timer);
    await this.sync();

    return !this.unsaved();
  };

  readonly unsaved = () => this.filesKeeping.size > 0 || this.edits !== this.taken;

  readonly keepsFile = (kept: Promise<void>) => {
    this.filesKeeping.add(kept);
    this.emit();

    void (async () => {
      await Promise.allSettled([kept]);
      this.filesKeeping.delete(kept);
      this.edited();
    })();
  };

  // A note made on this device and not yet in the workspace opens on a first empty block to type
  // into; the workspace adopts it when the note lands.
  private openMade() {
    if (!this.holdsBody() && this.host.making(this.fileId)) {
      layBlocksOnDoc(this.doc, []);
    }
  }

  private holdsBody() {
    return bodyRootOf(this.doc).length > 0;
  }

  // What the server lacks: the whole copy kept on the device before the first answer, since it
  // may hold typing the server never took.
  private lacking() {
    if (this.serverVector === null) {
      return this.holdsBody() ? Y.encodeStateAsUpdate(this.doc) : EMPTY_UPDATE;
    }

    return Y.encodeStateAsUpdate(this.doc, this.serverVector);
  }

  private edited() {
    const now = Date.now();
    this.dirtySince ??= now;
    clearTimeout(this.timer);
    const wait = Math.min(SYNC_PAUSE_MS, this.dirtySince + SYNC_MAX_WAIT_MS - now);
    this.timer = setTimeout(
      () => {
        void this.sync();
      },
      Math.max(0, wait),
    );
    this.emit();
  }

  private reached(online: boolean) {
    this.offline = !online;

    if (online) {
      void this.sync();
    } else {
      this.refresh();
    }
  }

  private async sync() {
    if (this.running !== null) {
      this.again = true;
      await this.running;

      return;
    }

    this.running = this.syncing();

    try {
      await this.running;
    } finally {
      this.running = null;
    }
  }

  private async syncing() {
    do {
      this.again = false;

      if (this.closed) {
        return;
      }

      await Promise.allSettled(this.filesKeeping);
      this.dirtySince = null;
      const update = this.lacking();
      const sent = this.edits;
      let answer: NoteSynced;

      try {
        answer = await this.host.sync(this.fileId, update, Y.encodeStateVector(this.doc));
      } catch {
        this.failed();

        return;
      }

      this.failures = 0;
      this.offline = false;
      this.took(answer);

      if (answer.kind === "synced") {
        this.taken = sent;
        this.again ||= this.edits !== sent;

        if (this.edits === sent) {
          this.kept?.keepSaved(Y.encodeSnapshot(Y.snapshot(this.doc)));
          this.mark?.saved();
        }

        this.emit();
      }
    } while (this.again);
  }

  private took(answer: NoteSynced) {
    switch (answer.kind) {
      case "missing": {
        if (!this.host.making(this.fileId)) {
          // The note is gone for good, so there is nothing its typing could save to.
          this.taken = this.edits;
          this.mark?.saved();
          this.show({ kind: "missing" });

          return;
        }

        this.openMade();
        this.show({ kind: "open", notice: this.notice() });
        this.failed();

        return;
      }

      case "deleted": {
        this.refused = "deleted";
        break;
      }

      case "synced":
      case "full":
      case "too-large":
      case "file-missing": {
        applyToDoc(this.doc, answer.update, FROM_SERVER);
        this.serverVector = answer.vector;
        this.refused = answer.kind === "synced" ? null : answer.kind;
        break;
      }

      default: {
        throw new Error(`unexpected ${String(answer satisfies never)}`);
      }
    }

    this.show({ kind: "open", notice: this.notice() });
  }

  private failed() {
    this.offline = !this.host.reach.get() || this.offline;
    const wait = RETRY_MS[Math.min(this.failures, RETRY_MS.length - 1)] ?? 0;
    this.failures += 1;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      void this.sync();
    }, wait);
    this.refresh();
  }

  private notice() {
    return this.refused ?? (this.offline && this.unsaved() ? "offline" : null);
  }

  private refresh() {
    if (this.current.kind === "open") {
      this.show({ kind: "open", notice: this.notice() });
    } else {
      this.emit();
    }
  }

  private show(next: NoteView) {
    const now = this.current;

    if (
      now.kind === next.kind &&
      (now.kind !== "open" || next.kind !== "open" || now.notice === next.notice) &&
      (now.kind !== "opening" || next.kind !== "opening" || now.stalled === next.stalled)
    ) {
      this.emit();

      return;
    }

    this.current = next;
    this.emit();
  }

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }
}
