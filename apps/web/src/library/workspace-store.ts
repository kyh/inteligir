import type { OpenNote } from "@repo/editor/item/item-editor";
import type { SidebarActions } from "@repo/ui/components/sidebar-core";
import type { RefObject } from "react";
import { createStore } from "zustand/vanilla";
import type { StoreApi } from "zustand/vanilla";

import { COMPOSER_START, composerAfter } from "./agent-composer.ts";
import type { ComposerEvent, ComposerState } from "./agent-composer.ts";

export const PANEL_TABS = ["info", "agent"] as const;

type PanelTab = (typeof PANEL_TABS)[number];

interface WorkspaceState {
  readonly panelTab: PanelTab;
  readonly paletteQuery: string | null;
  readonly composer: ComposerState;
  readonly openNote: OpenNote | null;
}

export interface WorkspaceStore {
  readonly store: StoreApi<WorkspaceState>;
  readonly panel: RefObject<SidebarActions | null>;
  readonly compose: (event: ComposerEvent) => void;
  readonly showPanelTab: (tab: PanelTab) => void;
  readonly revealPanel: (tab: PanelTab) => void;
  readonly togglePanel: () => void;
  readonly openPalette: () => void;
  readonly typePalette: (query: string) => void;
  readonly closePalette: () => void;
  readonly setOpenNote: (note: OpenNote | null) => void;
}

export const createWorkspaceStore = () => {
  const store = createStore<WorkspaceState>()(() => ({
    composer: COMPOSER_START,
    openNote: null,
    paletteQuery: null,
    panelTab: "info",
  }));

  const panel: WorkspaceStore["panel"] = { current: null };

  const showPanelTab = (panelTab: PanelTab) => {
    store.setState({ panelTab });
  };

  return {
    closePalette: () => {
      store.setState({ paletteQuery: null });
    },
    compose: (event) => {
      store.setState(({ composer }) => ({ composer: composerAfter(composer, event) }));
    },
    openPalette: () => {
      store.setState(({ paletteQuery }) => ({ paletteQuery: paletteQuery ?? "" }));
    },
    panel,
    revealPanel: (tab) => {
      showPanelTab(tab);
      panel.current?.open();
    },
    setOpenNote: (openNote) => {
      store.setState({ openNote });
    },
    showPanelTab,
    store,
    togglePanel: () => {
      panel.current?.toggle();
    },
    typePalette: (query) => {
      store.setState(({ paletteQuery }) => ({
        paletteQuery: paletteQuery === null ? null : query,
      }));
    },
  } satisfies WorkspaceStore;
};
