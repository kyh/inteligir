import type { Subject } from "../messages.ts";
import type { ShotKind } from "./menus.ts";
import type { AreaPick } from "./screenshot.ts";
import { shotSubject } from "./subjects.ts";
import type { SubjectTab } from "./subjects.ts";

type Bytes = Uint8Array<ArrayBuffer>;

export interface ShootTab extends SubjectTab {
  readonly windowId: number;
}

type AreaAnswer =
  | { readonly kind: "picked"; readonly pick: AreaPick }
  | { readonly kind: "cancelled" }
  | { readonly kind: "unavailable" };

export interface ShootDeps {
  readonly visible: (tab: ShootTab) => Promise<Bytes | null>;
  readonly full: (tab: ShootTab) => Promise<Bytes | null>;
  readonly pick: (tabId: number) => Promise<AreaAnswer>;
  readonly area: (tab: ShootTab, pick: AreaPick) => Promise<Bytes | null>;
}

type Capture =
  | { readonly kind: "shot"; readonly subject: Subject }
  | { readonly kind: "cancelled" }
  | { readonly kind: "refused" };

const CANCELLED: Capture = { kind: "cancelled" };
const REFUSED: Capture = { kind: "refused" };

const captured = (bytes: Bytes | null, tab: ShootTab, kind: ShotKind) => {
  const subject = bytes === null ? null : shotSubject(bytes, tab, kind);

  return subject === null ? REFUSED : ({ kind: "shot", subject } satisfies Capture);
};

const shootArea = async (deps: ShootDeps, tab: ShootTab) => {
  const answer = await deps.pick(tab.id);

  switch (answer.kind) {
    case "picked": {
      return captured(await deps.area(tab, answer.pick), tab, "area");
    }

    case "cancelled": {
      return CANCELLED;
    }

    case "unavailable": {
      return REFUSED;
    }

    default: {
      throw new Error(`unexpected ${String(answer satisfies never)}`);
    }
  }
};

export const shootTab = async (deps: ShootDeps, tab: ShootTab, kind: ShotKind) => {
  switch (kind) {
    case "visible": {
      return captured(await deps.visible(tab), tab, kind);
    }

    case "full": {
      return captured(await deps.full(tab), tab, kind);
    }

    case "area": {
      return await shootArea(deps, tab);
    }

    default: {
      throw new Error(`unexpected ${String(kind satisfies never)}`);
    }
  }
};

export const BUSY = { kind: "busy" } as const;

const capturing = new Set<number>();

export const onePerTab = async <T>(tabId: number, run: () => Promise<T>) => {
  if (capturing.has(tabId)) {
    return BUSY;
  }

  capturing.add(tabId);

  try {
    return await run();
  } finally {
    capturing.delete(tabId);
  }
};
