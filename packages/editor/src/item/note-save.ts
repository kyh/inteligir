import { deferred } from "@repo/contract/deferred";
import { sameBody } from "@repo/contract/library/derive-item";
import type { BodyBlock } from "@repo/contract/library/derive-item";
import type { HeldNote, NoteSave, NoteSaved } from "@repo/contract/library/held-note";
import { BODY_MAX_BYTES, bodyBytes } from "@repo/contract/library/library-wire";

import { mergeBlocks } from "@repo/editor/headless/body/merge-blocks";
import type { BodyReading } from "@repo/editor/headless/body/note-blocks";
import type { NoteHost, NoteStanding, UnsentNote } from "@repo/editor/host-io";

export const SAVE_PAUSE_MS = 1000;
export const SAVE_MAX_WAIT_MS = 5000;
const KEEPALIVE_MAX_BYTES = 60 * 1024;
const RETRY_MS = [1000, 2000, 5000, 10_000, 30_000];

export interface NoteBody {
  readonly mine: () => BodyReading;
  readonly lay: (blocks: readonly BodyBlock[]) => boolean;
}

export type NoteNotice =
  | "conflict"
  | "deleted"
  | "agent"
  | "offline"
  | "full"
  | "too-large"
  | "file-missing";

const TAKES_EDITS: ReadonlySet<NoteNotice> = new Set([
  "agent",
  "full",
  "too-large",
  "file-missing",
  "offline",
]);

export const takesNoEdit = (notice: NoteNotice | null) =>
  notice !== null && !TAKES_EDITS.has(notice);

export type NoteView =
  | { readonly kind: "opening"; readonly stalled: boolean }
  | { readonly kind: "missing" }
  | {
      readonly kind: "open";
      readonly drawn: number;
      readonly blocks: readonly BodyBlock[];
      readonly notice: NoteNotice | null;
    };

interface Loaded {
  readonly blocks: readonly BodyBlock[];
  readonly version: number;
}

type Phase =
  | { readonly kind: "idle" }
  | { readonly kind: "saving"; readonly request: number; readonly outlives: boolean }
  | { readonly kind: "merging"; readonly request: number }
  | { readonly kind: "failing"; readonly retry: ReturnType<typeof setTimeout> }
  | { readonly kind: "conflict"; readonly theirs: HeldNote };

const IDLE: Phase = { kind: "idle" };

const earliest = (a: number | null, b: number | null) => {
  if (a === null) {
    return b;
  }

  return b === null ? a : Math.min(a, b);
};

interface PageTarget {
  readonly addEventListener: (type: string, listener: () => void) => void;
  readonly removeEventListener: (type: string, listener: () => void) => void;
}

/** The page a note is open on: its visibility and the events that end a stay on it. */
export interface NotePage {
  readonly document: PageTarget & { readonly visibilityState: DocumentVisibilityState };
  readonly window: PageTarget;
}

export class NoteSaver {
  readonly itemId: string;
  private readonly host: NoteHost;
  private readonly page: NotePage;
  private readonly listeners = new Set<() => void>();
  private current: NoteView = { kind: "opening", stalled: false };
  private session: symbol | null = null;
  private body: NoteBody | null = null;
  private base: Loaded | null = null;
  private title = "";
  private drawn = 0;
  private phase: Phase = IDLE;
  private dirtySince: number | null = null;
  private lastEdit = 0;
  private sentSince: number | null = null;
  private flushing = false;
  private behind = false;
  private requests = 0;
  private failures = 0;
  private deleted = false;
  private full = false;
  private tooLarge = false;
  private fileMissing: readonly BodyBlock[] | null = null;
  private offline = false;
  private kept = false;
  private readonly agentCalls = new Set<string>();
  private readonly filesKeeping = new Set<Promise<void>>();
  private readsAsked = 0;
  private reading = false;
  private pause: ReturnType<typeof setTimeout> | undefined;
  private readonly waiters = new Set<() => void>();
  private readonly stops: (() => void)[] = [];

  constructor(itemId: string, host: NoteHost, page: NotePage) {
    this.itemId = itemId;
    this.host = host;
    this.page = page;
  }

  readonly view = () => this.current;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);

    return (() => {
      this.listeners.delete(listener);
    }) satisfies () => void;
  };

  readonly start = () => {
    if (this.session !== null) {
      return;
    }

    this.session = Symbol("a start");
    const { reach } = this.host;
    this.offline = !reach.get();
    this.stops.push(
      reach.subscribe(() => {
        this.reached(reach.get());
      }),
      this.host.follow(this.itemId, (standing) => {
        this.stands(standing);
      }),
      this.onPage(),
    );

    if (this.base === null) {
      void this.open();

      return;
    }

    void this.readLatest();
    this.next();
  };

  readonly close = () => {
    if (this.session === null) {
      return;
    }

    this.flush();
    this.session = null;
    clearTimeout(this.pause);

    if (this.phase.kind !== "idle" && this.phase.kind !== "conflict") {
      this.dirtySince = earliest(this.sentSince, this.dirtySince);
      this.sentSince = null;
      this.flushing = false;
      this.enter(IDLE);
    }

    this.agentCalls.clear();

    for (const stop of this.stops.splice(0)) {
      stop();
    }

    this.body = null;
    this.tell();
  };

  readonly bind = (body: NoteBody) => {
    this.body = body;
    this.next();

    return (() => {
      if (this.body === body) {
        this.flush();
        this.body = null;
      }
    }) satisfies () => void;
  };

  readonly edited = () => {
    if (this.session === null || this.base === null) {
      return;
    }

    this.lastEdit = Date.now();
    this.dirtySince ??= this.lastEdit;
    this.next();
  };

  readonly flush = () => {
    if (this.session === null || this.base === null) {
      return;
    }

    this.seeUnheardEdit();

    if (this.dirtySince === null) {
      return;
    }

    if (this.phase.kind === "failing") {
      this.enter(IDLE);
    }

    if (this.phase.kind === "idle") {
      this.send();

      return;
    }

    this.flushing = true;
  };

  readonly holds = async () => {
    while (this.keepsFiles()) {
      await this.nextMove();
    }

    this.flush();

    while (this.awaitsSave()) {
      await this.nextMove();

      if (this.phase.kind === "idle") {
        this.flush();
      }
    }

    return this.session === null || !this.typingUnsaved() || this.keptOnDevice();
  };

  readonly unsaved = () => this.keepsFiles() || this.typingUnsaved();

  readonly unloadLoses = () => {
    const { phase } = this;

    if (this.keepsFiles()) {
      return true;
    }

    if (!this.typingUnsaved()) {
      return false;
    }

    if (this.offline) {
      return !this.keptOnDevice();
    }

    if (phase.kind === "saving" && phase.outlives) {
      return this.dirtySince !== null;
    }

    if ((phase.kind !== "idle" && phase.kind !== "saving") || this.blocked()) {
      return true;
    }

    const mine = this.body?.mine() ?? null;

    return mine?.kind !== "whole" || bodyBytes(mine.blocks) > KEEPALIVE_MAX_BYTES;
  };

  readonly keepsFile = (kept: Promise<void>) => {
    void this.awaitFile(kept);
  };

  readonly agentEditing = (callId: string) => {
    if (this.session === null || this.agentCalls.has(callId)) {
      return;
    }

    this.flush();
    this.agentCalls.add(callId);
    this.emit();
  };

  readonly agentEdited = (callId: string) => {
    if (!this.agentCalls.delete(callId)) {
      return;
    }

    void this.readLatest();
    this.next();
  };

  readonly showLatest = () => {
    if (this.phase.kind !== "conflict") {
      return;
    }

    const { theirs } = this.phase;
    this.enter(IDLE);
    this.dirtySince = null;
    this.flushing = false;
    this.loaded(theirs);
    this.redraw(theirs.blocks);
    void this.readLatest();
  };

  readonly mine = () => {
    const blocks = this.body?.mine().blocks ?? null;

    return (blocks === null ? null : { blocks, title: this.title }) satisfies {
      readonly title: string;
      readonly blocks: BodyBlock[];
    } | null;
  };

  private async open() {
    const { session } = this;
    let note: HeldNote | null = null;
    const unsent = this.host.unsent.read(this.itemId);

    try {
      note = await this.host.read(this.itemId);
    } catch {
      if (this.session !== session) {
        return;
      }

      if (unsent === null) {
        this.current = { kind: "opening", stalled: true };
        this.tell();
      } else {
        this.reopen(unsent);
      }

      return;
    }

    if (this.session !== session) {
      return;
    }

    if (note === null) {
      this.host.unsent.write(this.itemId, null);
      this.current = { kind: "missing" };
      this.tell();

      return;
    }

    if (
      unsent === null ||
      unsent.baseVersion > note.version ||
      sameBody(unsent.blocks, note.blocks)
    ) {
      this.host.unsent.write(this.itemId, null);
      this.loaded(note);
      this.redraw(note.blocks);

      return;
    }

    this.deleted = note.deleted;
    this.reopen(unsent);
  }

  private reopen(unsent: UnsentNote) {
    this.kept = true;
    this.base = { blocks: unsent.baseBlocks, version: unsent.baseVersion };
    this.title = unsent.title;
    this.redraw(unsent.blocks);
    this.lastEdit = Date.now();
    this.dirtySince = this.lastEdit;
    this.next();
  }

  private loaded(note: HeldNote) {
    this.base = { blocks: note.blocks, version: note.version };
    this.title = note.title;
    this.deleted = note.deleted;
  }

  private redraw(blocks: readonly BodyBlock[]) {
    this.body = null;
    this.drawn += 1;
    this.current = { blocks, drawn: this.drawn, kind: "open", notice: this.notice() };
    this.tell();
  }

  private notice() {
    if (this.phase.kind === "conflict") {
      return "conflict" as const;
    }

    if (this.deleted) {
      return "deleted" as const;
    }

    if (this.agentCalls.size > 0) {
      return "agent" as const;
    }

    if (this.tooLarge) {
      return "too-large" as const;
    }

    if (this.offline) {
      return "offline" as const;
    }

    if (this.full) {
      return "full" as const;
    }

    return (this.fileMissing === null ? null : "file-missing") satisfies NoteNotice | null;
  }

  private blocked() {
    return this.phase.kind === "conflict" || this.deleted || this.agentCalls.size > 0;
  }

  private typingUnsaved() {
    return this.dirtySince !== null || this.phase.kind !== "idle";
  }

  private keepsFiles() {
    const { current } = this;

    return this.filesKeeping.size > 0 && current.kind === "open" && !takesNoEdit(current.notice);
  }

  private async awaitFile(kept: Promise<void>) {
    this.filesKeeping.add(kept);
    this.tell();
    await Promise.allSettled([kept]);
    this.filesKeeping.delete(kept);
    this.tell();
  }

  private keptOnDevice() {
    const typed = this.body?.mine() ?? null;

    return this.offline && typed?.kind === "whole" && this.keep(typed.blocks);
  }

  private keep(blocks: readonly BodyBlock[]) {
    const { base } = this;

    if (base === null) {
      return false;
    }

    const written = this.host.unsent.write(this.itemId, {
      baseBlocks: base.blocks,
      baseVersion: base.version,
      blocks,
      title: this.title,
    });

    this.kept ||= written;

    return written;
  }

  private forgetKept() {
    if (this.kept && this.dirtySince === null && this.phase.kind === "idle") {
      this.kept = false;
      this.host.unsent.write(this.itemId, null);
    }
  }

  private awaitsSave() {
    const { kind } = this.phase;

    return kind === "saving" || kind === "merging";
  }

  private enter(phase: Phase) {
    if (this.phase.kind === "failing") {
      clearTimeout(this.phase.retry);
    }

    this.phase = phase;
  }

  private next() {
    clearTimeout(this.pause);
    const { dirtySince } = this;

    if (this.session === null || this.phase.kind !== "idle" || dirtySince === null) {
      this.emit();

      return;
    }

    if (this.flushing) {
      this.send();

      return;
    }

    const due = Math.min(this.lastEdit + SAVE_PAUSE_MS, dirtySince + SAVE_MAX_WAIT_MS);
    this.pause = setTimeout(
      () => {
        this.pause = undefined;

        if (this.phase.kind === "idle") {
          this.send();
        }
      },
      Math.max(0, due - Date.now()),
    );
    this.emit();
  }

  private send(leaving = false) {
    const { base, body } = this;
    clearTimeout(this.pause);
    this.flushing = false;

    if (base === null || body === null || this.session === null || this.blocked()) {
      this.emit();

      return;
    }

    const reading = body.mine();
    const { blocks } = reading;
    this.tooLarge = reading.kind === "partial";

    if (!this.tooLarge && sameBody(blocks, base.blocks)) {
      this.dirtySince = null;
      this.forgetKept();
      this.emit();

      return;
    }

    if (this.tooLarge) {
      this.emit();

      return;
    }

    if (this.offline) {
      this.keep(blocks);
      this.emit();

      return;
    }

    const bytes = bodyBytes(blocks);
    this.full = bytes > BODY_MAX_BYTES;
    const outlives = bytes <= KEEPALIVE_MAX_BYTES;
    const refused = this.fileMissing !== null && sameBody(blocks, this.fileMissing);

    if (this.full || refused || (leaving && !outlives)) {
      this.emit();

      return;
    }

    this.requests += 1;
    const request = this.requests;
    this.sentSince = earliest(this.sentSince, this.dirtySince);
    this.dirtySince = null;
    this.enter({ kind: "saving", outlives, request });
    this.emit();
    void this.save(request, { baseVersion: base.version, blocks, id: this.itemId }, outlives);
  }

  private async save(request: number, save: NoteSave, outlives: boolean) {
    let answer: NoteSaved | null = null;

    try {
      answer = await this.host.save(save, outlives);
    } catch {
      answer = null;
    }

    if (answer?.kind === "saved" && (this.base === null || answer.version > this.base.version)) {
      this.base = { blocks: save.blocks, version: answer.version };
    }

    const { phase } = this;

    if (phase.kind === "saving" && phase.request === request) {
      this.answered(answer, save.blocks);
    }
  }

  private answered(answer: NoteSaved | null, sent: readonly BodyBlock[]) {
    const unsent = this.sentSince;
    this.sentSince = null;

    if (answer !== null && answer.kind !== "stale") {
      this.fileMissing = answer.kind === "file-missing" ? sent : null;
    }

    if (answer?.kind === "saved") {
      this.failures = 0;
      this.enter(IDLE);
      this.forgetKept();

      if (this.behind) {
        this.behind = false;
        void this.readLatest();
      }

      this.next();

      return;
    }

    this.dirtySince = earliest(unsent, this.dirtySince);

    if (answer === null) {
      this.fail();

      return;
    }

    switch (answer.kind) {
      case "stale": {
        void this.merge();

        return;
      }

      case "full": {
        this.full = true;
        break;
      }

      case "deleted": {
        this.deleted = true;
        break;
      }

      case "file-missing": {
        break;
      }

      case "missing": {
        this.gone();

        return;
      }

      default: {
        throw new Error(`unexpected ${String(answer satisfies never)}`);
      }
    }

    this.enter(IDLE);
    this.flushing = false;
    this.next();
  }

  private fail() {
    const delay = RETRY_MS[Math.min(this.failures, RETRY_MS.length - 1)];
    this.failures += 1;

    const retry = setTimeout(() => {
      this.enter(IDLE);
      this.send();
    }, delay);

    this.enter({ kind: "failing", retry });
    this.emit();
  }

  private async merge() {
    this.requests += 1;
    const request = this.requests;
    this.enter({ kind: "merging", request });
    this.emit();
    let theirs: HeldNote | null = null;

    try {
      theirs = await this.host.read(this.itemId);
    } catch {
      if (this.phase.kind === "merging" && this.phase.request === request) {
        this.fail();
      }

      return;
    }

    if (this.phase.kind !== "merging" || this.phase.request !== request) {
      return;
    }

    if (theirs === null) {
      this.gone();

      return;
    }

    const { base } = this;
    const mine = this.body?.mine().blocks ?? null;

    if (base === null || mine === null) {
      this.enter(IDLE);
      this.next();

      return;
    }

    this.deleted = theirs.deleted;
    this.title = theirs.title;
    const merged = mergeBlocks(base.blocks, mine, theirs.blocks);

    if (merged.kind === "conflict") {
      clearTimeout(this.pause);
      this.flushing = false;
      this.enter({ kind: "conflict", theirs });
      this.emit();

      return;
    }

    this.base = { blocks: theirs.blocks, version: theirs.version };
    this.enter(IDLE);
    this.lay(merged.blocks);
    this.dirtySince ??= Date.now();
    this.send();
  }

  private async readLatest() {
    if (this.session === null || this.base === null) {
      return;
    }

    this.readsAsked += 1;

    if (this.reading) {
      return;
    }

    this.reading = true;
    let answered = 0;

    while (answered < this.readsAsked && this.session !== null) {
      answered = this.readsAsked;

      const [read] = await Promise.allSettled([this.host.read(this.itemId)]);

      if (read.status === "fulfilled") {
        if (read.value === null) {
          this.gone();
        } else if (this.session !== null) {
          this.fresh(read.value);
        }
      }
    }

    this.reading = false;
  }

  private fresh(theirs: HeldNote) {
    const { base } = this;
    this.deleted = theirs.deleted;
    this.title = theirs.title;

    if (base !== null && theirs.version > base.version) {
      this.seeUnheardEdit();

      if (this.phase.kind === "idle" && this.dirtySince === null) {
        this.loaded(theirs);
        this.lay(theirs.blocks);
      } else {
        this.behind = true;
      }
    }

    this.next();
  }

  private seeUnheardEdit() {
    const { base, body } = this;

    if (this.dirtySince !== null || base === null || body === null) {
      return;
    }

    const reading = body.mine();

    if (reading.kind === "partial" || !sameBody(reading.blocks, base.blocks)) {
      this.lastEdit = Date.now();
      this.dirtySince = this.lastEdit;
    }
  }

  private lay(blocks: readonly BodyBlock[]) {
    if (this.body?.lay(blocks) !== true) {
      this.redraw(blocks);
    }
  }

  private gone() {
    clearTimeout(this.pause);
    this.enter(IDLE);
    this.dirtySince = null;
    this.flushing = false;
    this.current = { kind: "missing" };
    this.tell();
  }

  private stands({ deleted, version }: NoteStanding) {
    if (this.session === null || this.base === null) {
      return;
    }

    const restored = this.deleted && !deleted;
    this.deleted = deleted;

    if (version > this.base.version || restored) {
      void this.readLatest();
    }

    this.next();
  }

  private reached(online: boolean) {
    if (this.session === null || online !== this.offline) {
      return;
    }

    this.offline = !online;
    const { current } = this;

    if (online && current.kind === "opening" && current.stalled) {
      this.current = { kind: "opening", stalled: false };
      void this.open();

      return;
    }

    if (this.phase.kind === "failing") {
      this.enter(IDLE);
    }

    if (online) {
      void this.readLatest();
    }

    this.next();
  }

  private onPage() {
    const { document, window } = this.page;

    const hidden = () => {
      if (document.visibilityState === "hidden") {
        this.flush();
      }
    };

    const leaving = () => {
      const { phase } = this;

      if (phase.kind !== "saving" || phase.outlives) {
        this.flush();

        return;
      }

      this.dirtySince = earliest(this.sentSince, this.dirtySince);
      this.send(true);
    };

    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", leaving);

    return (() => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", leaving);
    }) satisfies () => void;
  }

  private async nextMove() {
    const moved = deferred();

    const waiter = () => {
      moved.resolve();
    };

    this.waiters.add(waiter);
    await moved.promise;
    this.waiters.delete(waiter);
  }

  private emit() {
    const { current } = this;

    if (current.kind === "open") {
      const notice = this.notice();

      if (notice !== current.notice) {
        this.current = { ...current, notice };
      }
    }

    this.tell();
  }

  private tell() {
    for (const waiter of this.waiters) {
      waiter();
    }

    for (const listener of this.listeners) {
      listener();
    }
  }
}
