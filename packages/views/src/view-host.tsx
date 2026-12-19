import type { ListedFile } from "@repo/client/workspace-queries";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { PropertyDef, PropertySave, PropertyType } from "@repo/contract/workspace/properties";
import type { View } from "@repo/contract/workspace/views";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

/**
 * Everything a view asks of the app around it. Web answers from its commands; the iPhone answers
 * from native code, across the Expo DOM bridge, so every call returns nothing and the view
 * redraws from the files it is handed next.
 */
export interface FoundFile {
  readonly id: string;
  readonly title: string;
}

export interface ViewHost {
  readonly changeView: (view: View) => void;
  readonly coverUrl: (file: ListedFile) => string | null;
  /** Files whose title holds the words, in one folder or in all, for a relation's picker. */
  readonly findFiles: (words: string, folderId: string | null) => Promise<readonly FoundFile[]>;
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

const ViewHostContext = createContext<ViewHost | null>(null);

export const ViewHostProvider = ({ host, children }: { host: ViewHost; children: ReactNode }) => (
  <ViewHostContext value={host}>{children}</ViewHostContext>
);

export const useViewHost = () => {
  const host = useContext(ViewHostContext);

  if (host === null) {
    throw new Error("useViewHost must be used inside ViewHostProvider");
  }

  return host;
};

const CLOCK_TICK_MS = 60_000;

/** The time now, redrawn each minute so today's marks move past midnight. */
export const useNow = () => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = setInterval(() => {
      setNow(Date.now());
    }, CLOCK_TICK_MS);

    return () => {
      clearInterval(tick);
    };
  }, []);

  return now;
};
