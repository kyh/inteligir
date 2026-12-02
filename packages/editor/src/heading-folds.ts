import type { TElement } from "platejs";
import { z } from "zod";
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

import { blockId } from "@repo/editor/headless/node-props";
import { HEADING_RANK } from "@repo/editor/toc-outline";

const STORAGE_KEY = "inteligir.collapsed-headings";

type Folds = Readonly<Record<string, readonly string[]>>;

const STORED_FOLDS = z.record(z.string(), z.array(z.string()));

export const foldsStore = createStore<Folds>()(
  persist(() => ({}), {
    merge: (stored) => STORED_FOLDS.safeParse(stored).data ?? {},
    name: STORAGE_KEY,
  }),
);

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      void foldsStore.persist.rehydrate();
    }
  });
}

export const forgetHeadingFolds = () => {
  foldsStore.setState({}, true);
};

const headingIds = (children: readonly TElement[]) =>
  new Set(
    children.flatMap((child) => {
      const id = blockId(child);

      return HEADING_RANK.has(child.type) && id !== undefined ? [id] : [];
    }),
  ) satisfies ReadonlySet<string>;

export const toggleFold = (itemId: string, headingId: string, children: readonly TElement[]) => {
  const held = headingIds(children);
  foldsStore.setState(({ [itemId]: folded = [], ...others }) => {
    const flipped = folded.includes(headingId)
      ? folded.filter((id) => id !== headingId)
      : [...folded, headingId];

    const kept = flipped.filter((id) => held.has(id));

    return kept.length === 0 ? others : { ...others, [itemId]: kept };
  }, true);
};

export const NO_FOLDS: readonly string[] = [];

export interface Derived {
  itemId: string;
  folded: readonly string[];
  hidden: ReadonlySet<string>;
}

export const derive = (
  children: readonly TElement[],
  itemId: string,
  folded: readonly string[],
) => {
  const hidden = new Set<string>();
  const stack: number[] = [];

  for (const child of children) {
    const id = blockId(child);
    const rank = HEADING_RANK.get(child.type);

    if (rank !== undefined) {
      while (stack.length > 0 && (stack.at(-1) ?? 0) >= rank) {
        stack.pop();
      }
    }

    if (id === undefined) {
      continue;
    }

    if (stack.length > 0) {
      hidden.add(id);
    }

    if (rank !== undefined && folded.includes(id)) {
      stack.push(rank);
    }
  }

  return { folded, hidden, itemId } satisfies Derived;
};
