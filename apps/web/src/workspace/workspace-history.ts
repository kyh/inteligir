import type { ItemKind } from "@repo/contract/items/item-kind";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import type { ListingFilter } from "@repo/contract/workspace/listing-filter";
import type { SavedView } from "@repo/contract/workspace/saved-views";
import { useSyncExternalStore } from "react";
import { z } from "zod";

import {
  workspaceHref,
  parseWorkspaceAddress,
  scopeAddress,
  viewAddress,
} from "./workspace-address.ts";
import type { WorkspaceAddress } from "./workspace-address.ts";

interface Shown {
  readonly href: string;
  readonly address: WorkspaceAddress;
  readonly index: number | null;
}

interface LeaveGate {
  readonly holdsWork: () => boolean;
  readonly mayLeave: () => Promise<boolean>;
}

interface Asking {
  readonly kind: "asking";
  readonly to: WorkspaceAddress;
  readonly by: number | null;
}

type Leaving =
  | { readonly kind: "idle" }
  | { readonly kind: "restoring"; readonly to: WorkspaceAddress; readonly by: number }
  | Asking
  | { readonly kind: "leaving" };

type LeaveEvent =
  | {
      readonly kind: "popped";
      readonly to: WorkspaceAddress;
      readonly by: number | null;
      readonly guarded: boolean;
    }
  | { readonly kind: "answered"; readonly of: Asking; readonly leave: boolean }
  | { readonly kind: "wrote" };

type LeaveEffect =
  | { readonly kind: "told" }
  | { readonly kind: "traverse"; readonly by: number }
  | { readonly kind: "push-shown" }
  | { readonly kind: "ask"; readonly asking: Asking }
  | { readonly kind: "write"; readonly to: WorkspaceAddress };

interface LeaveStep {
  readonly leaving: Leaving;
  readonly effects: readonly LeaveEffect[];
}

const IDLE: Leaving = { kind: "idle" };

const askAfter = (to: WorkspaceAddress, by: number | null, before: readonly LeaveEffect[]) => {
  const asking: Asking = { by, kind: "asking", to };

  return { effects: [...before, { asking, kind: "ask" }], leaving: asking } satisfies LeaveStep;
};

const leaveAfter = (leaving: Leaving, event: LeaveEvent) => {
  if (event.kind === "wrote") {
    return { effects: [], leaving: IDLE } satisfies LeaveStep;
  }

  if (event.kind === "answered") {
    if (leaving !== event.of) {
      return { effects: [], leaving } satisfies LeaveStep;
    }

    if (!event.leave) {
      return { effects: [], leaving: IDLE } satisfies LeaveStep;
    }

    return event.of.by === null
      ? ({ effects: [{ kind: "write", to: event.of.to }], leaving: IDLE } satisfies LeaveStep)
      : ({
          effects: [{ by: event.of.by, kind: "traverse" }],
          leaving: { kind: "leaving" },
        } satisfies LeaveStep);
  }

  switch (leaving.kind) {
    case "restoring": {
      return askAfter(leaving.to, leaving.by, []);
    }

    case "leaving": {
      return { effects: [{ kind: "told" }], leaving: IDLE } satisfies LeaveStep;
    }

    case "idle":
    case "asking": {
      if (!event.guarded) {
        return { effects: [{ kind: "told" }], leaving: IDLE } satisfies LeaveStep;
      }

      return event.by === null
        ? askAfter(event.to, null, [{ kind: "push-shown" }])
        : ({
            effects: [{ by: -event.by, kind: "traverse" }],
            leaving: { by: event.by, kind: "restoring", to: event.to },
          } satisfies LeaveStep);
    }

    default: {
      throw new Error(`unexpected ${String(leaving satisfies never)}`);
    }
  }
};

const listeners = new Set<() => void>();
let shown: Shown | null = null;
let gate: LeaveGate | null = null;
let leaving: Leaving = IDLE;

const hrefNow = () => `${window.location.pathname}${window.location.search}`;

const entryState = z.object({ workspaceIndex: z.int() });

const indexNow = () => entryState.safeParse(window.history.state).data?.workspaceIndex ?? null;

const addressNow = () =>
  parseWorkspaceAddress(window.location.pathname, new URLSearchParams(window.location.search));

const read = () => {
  const href = hrefNow();

  if (shown !== null && (shown.href === href || leaving.kind === "restoring")) {
    return shown.address;
  }

  shown = { address: addressNow(), href, index: indexNow() };

  return shown.address;
};

const told = () => {
  for (const listener of listeners) {
    listener();
  }
};

const put = (to: WorkspaceAddress, replace: boolean) => {
  const href = workspaceHref(to);
  const at = indexNow() ?? 0;

  if (replace) {
    window.history.replaceState({ workspaceIndex: at }, "", href);
  } else {
    window.history.pushState({ workspaceIndex: at + 1 }, "", href);
  }
};

const moved = (event: LeaveEvent) => {
  const step = leaveAfter(leaving, event);
  ({ leaving } = step);

  for (const effect of step.effects) {
    switch (effect.kind) {
      case "told": {
        told();
        break;
      }

      case "traverse": {
        window.history.go(effect.by);
        break;
      }

      case "push-shown": {
        if (shown !== null) {
          window.history.pushState(null, "", shown.href);
        }

        break;
      }

      case "ask": {
        const guard = gate;
        void (async () => {
          const leave = guard === null || (await guard.mayLeave());
          moved({ kind: "answered", leave, of: effect.asking });
        })();

        break;
      }

      case "write": {
        put(effect.to, false);
        told();
        break;
      }

      default: {
        throw new Error(`unexpected ${String(effect satisfies never)}`);
      }
    }
  }
};

const write = (to: WorkspaceAddress, replace: boolean) => {
  put(to, replace);
  moved({ kind: "wrote" });
  told();
};

const popped = () => {
  const from = shown;
  const to = addressNow();
  const index = indexNow();

  const fromIndex = from?.index ?? null;
  const by = fromIndex === null || index === null || index === fromIndex ? null : index - fromIndex;

  const guarded =
    from !== null && gate !== null && to.openItem !== from.address.openItem && gate.holdsWork();

  moved({ by, guarded, kind: "popped", to });
};

export const followWorkspaceAddress = (listener: () => void) => {
  if (listeners.size === 0) {
    window.addEventListener("popstate", popped);

    if (indexNow() === null) {
      window.history.replaceState({ workspaceIndex: 0 }, "", hrefNow());
      shown = null;
    }
  }

  listeners.add(listener);

  return (() => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      window.removeEventListener("popstate", popped);
    }
  }) satisfies () => void;
};

export const useWorkspaceAddress = () => useSyncExternalStore(followWorkspaceAddress, read);

export const guardLeaves = (guard: LeaveGate) => {
  gate = guard;

  return (() => {
    if (gate === guard) {
      gate = null;
    }
  }) satisfies () => void;
};

interface Move {
  readonly replace?: boolean;
  readonly unasked?: boolean;
}

const go = async (to: WorkspaceAddress, { replace = false, unasked = false }: Move = {}) => {
  const guard = gate;

  if (!unasked && guard !== null && to.openItem !== read().openItem && !(await guard.mayLeave())) {
    return;
  }

  write(to, replace);
};

const toItem = (openItem: string | null, find: string | null, unasked: boolean) => {
  const now = read();
  void go({ ...now, find, openItem }, { replace: openItem === now.openItem, unasked });
};

export const workspaceGoes = {
  closeItem: (leave?: { readonly unasked: true }) => {
    toItem(null, null, leave?.unasked === true);
  },
  closeSettings: () => {
    void go({ ...read(), settings: false });
  },
  dropFind: () => {
    write({ ...read(), find: null }, true);
  },
  now: read,
  openItem: (itemId: string, find?: string) => {
    toItem(itemId, find ?? null, false);
  },
  openSettings: () => {
    void go({ ...read(), settings: true });
  },
  showFilter: (filter: ListingFilter) => {
    void go({ ...read(), filter }, { replace: true });
  },
  showKind: (kind: ItemKind | null) => {
    void go({ ...read(), kind }, { replace: true });
  },
  showScope: (scope: WorkspaceScope) => {
    void go(scopeAddress(scope));
  },
  showView: (view: SavedView) => {
    void go(viewAddress(view));
  },
  showWords: (words: string | null, scope?: WorkspaceScope) => {
    const from = scope === undefined ? read() : scopeAddress(scope);
    void go({ ...from, find: null, openItem: null, words });
  },
};

export type WorkspaceGoes = typeof workspaceGoes;
