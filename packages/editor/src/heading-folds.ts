import { z } from "zod";
import { persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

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
