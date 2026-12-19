import type { ListedFile } from "@repo/client/workspace-queries";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { PropertyDef, PropertySave, PropertyType } from "@repo/contract/workspace/properties";
import { dayOf } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import type { ViewChoice, ViewEmbeds } from "@repo/editor/host-io";
import { ViewBody, ViewTruncated } from "@repo/views/view-body";
import { ViewHostProvider, useNow } from "@repo/views/view-host";
import type { FoundFile, ViewHost } from "@repo/views/view-host";
import { viewRowsOf } from "@repo/views/view-rows";
import { ViewToolbar } from "@repo/views/view-toolbar";
import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

export type PageViewChoice = ViewChoice;

/** A view a note shows, as the app read it. */
export interface EmbeddedView {
  readonly view: View;
  readonly files: ListedFile[];
  readonly related: ListedFile[];
  readonly truncated: boolean;
}

/** What the note page is handed to draw the views a note shows. */
export interface PageViewProps {
  readonly embeddedViews: Record<string, EmbeddedView | null>;
  readonly embeddedDefs: PropertyDef[];
  readonly watchViews: (ids: string[]) => void;
  readonly viewChoices: () => Promise<ViewChoice[]>;
  readonly changeView: (view: View) => void;
  readonly findFiles: (words: string, folderId: string | null) => Promise<FoundFile[]>;
  readonly newNoteIn: (folderId: string, placed: PropertyOp | null) => void;
  readonly openFile: (fileId: string) => void;
  readonly removeProperty: (name: string) => void;
  readonly removeView: (view: View) => void;
  readonly renameProperty: (def: PropertyDef) => void;
  readonly renameView: (view: View) => void;
  readonly retypeProperty: (def: PropertyDef, type: PropertyType) => void;
  readonly saveProperty: (save: PropertySave) => void;
  readonly setProperty: (fileId: string, op: PropertyOp) => void;
}

interface PageViewsBridge {
  readonly subscribe: (listener: () => void) => () => void;
  readonly embedded: (viewId: string) => EmbeddedView | null | undefined;
  readonly defs: () => PropertyDef[];
  readonly watch: (viewId: string, by: number) => void;
  readonly host: ViewHost;
}

const BridgeContext = createContext<PageViewsBridge | null>(null);

const useBridge = () => {
  const bridge = useContext(BridgeContext);

  if (bridge === null) {
    throw new Error("a linked view must sit inside PageViewsProvider");
  }

  return bridge;
};

export const PageViewsProvider = ({
  bridge,
  children,
}: {
  readonly bridge: PageViewsBridge;
  readonly children: ReactNode;
}) => <BridgeContext value={bridge}>{children}</BridgeContext>;

const Drawn = ({ embedded }: { embedded: EmbeddedView }) => {
  const bridge = useBridge();
  const { view, files, related, truncated } = embedded;
  const defs = useSyncExternalStore(bridge.subscribe, bridge.defs);
  const rows = viewRowsOf({ defs, files, related, today: dayOf(useNow()), truncated, view });

  return (
    <ViewHostProvider host={bridge.host}>
      <div className="flex items-center gap-2 overflow-x-auto border-b border-border px-3 py-1">
        <span className="truncate font-semibold">{view.name}</span>
        <div className="ml-auto">
          <ViewToolbar view={view} defs={defs} shown={rows.fields} />
        </div>
      </div>
      <ViewTruncated rows={rows} />
      <div className="max-h-[480px] overflow-auto">
        <ViewBody view={view} rows={rows} />
      </div>
    </ViewHostProvider>
  );
};

const Embed = ({ viewId }: { readonly viewId: string }) => {
  const bridge = useBridge();
  const embedded = useSyncExternalStore(bridge.subscribe, () => bridge.embedded(viewId));

  useEffect(() => {
    bridge.watch(viewId, 1);

    return () => {
      bridge.watch(viewId, -1);
    };
  }, [bridge, viewId]);

  if (embedded === undefined || embedded === null) {
    return (
      <p className="m-0 px-3 py-2 text-muted-foreground">
        {embedded === null ? "This view was deleted." : "Reading…"}
      </p>
    );
  }

  return <Drawn embedded={embedded} />;
};

export const drawView = (viewId: string) => <Embed viewId={viewId} />;

/**
 * The note page's linked views: each embed says it's showing, the app reads that view and hands
 * its files back as props, and the embed draws them with the web's own view code.
 */
export const pageViews = (first: PageViewProps) => {
  let props = first;
  const listeners = new Set<() => void>();
  const shown = new Map<string, number>();

  const host = {
    changeView: (view) => {
      props.changeView(view);
    },
    // a cover is bytes on this iPhone, which the page has no way to load
    coverUrl: () => null,
    findFiles: async (words, folderId) => await props.findFiles(words, folderId),
    newNoteIn: (folderId, placed) => {
      props.newNoteIn(folderId, placed);
    },
    openFile: (fileId) => {
      props.openFile(fileId);
    },
    removeProperty: (name) => {
      props.removeProperty(name);
    },
    removeView: (view) => {
      props.removeView(view);
    },
    renameProperty: (def) => {
      props.renameProperty(def);
    },
    renameView: (view) => {
      props.renameView(view);
    },
    retypeProperty: (def, type) => {
      props.retypeProperty(def, type);
    },
    saveProperty: (save) => {
      props.saveProperty(save);
    },
    setProperty: (fileId, op) => {
      props.setProperty(fileId, op);
    },
  } satisfies ViewHost;

  const bridge = {
    defs: () => props.embeddedDefs,
    embedded: (viewId) => props.embeddedViews[viewId],
    host,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    watch: (viewId, by) => {
      const count = (shown.get(viewId) ?? 0) + by;

      if (count <= 0) {
        shown.delete(viewId);
      } else {
        shown.set(viewId, count);
      }

      props.watchViews([...shown.keys()].toSorted());
    },
  } satisfies PageViewsBridge;

  return {
    bridge,
    follow: (next: PageViewProps) => {
      const changed =
        next.embeddedViews !== props.embeddedViews || next.embeddedDefs !== props.embeddedDefs;

      props = next;

      if (changed) {
        for (const listener of listeners) {
          listener();
        }
      }
    },
    views: { choices: async () => await props.viewChoices() } satisfies ViewEmbeds,
  };
};
