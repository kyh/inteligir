import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { AnyPluginConfig } from "platejs";
import type { usePlateEditor } from "platejs/react";

type EditorOptions = NonNullable<Parameters<typeof usePlateEditor>[0]>;

/** What a note's own editor is built from, so a block can draw other blocks the same way. */
export interface NestedEditorParts {
  readonly components: EditorOptions["components"];
  readonly override: EditorOptions["override"];
  readonly plugins: readonly AnyPluginConfig[];
  /** How many synced copies deep this editor sits, so a copy of a copy stops. */
  readonly depth: number;
}

const NestedEditorContext = createContext<NestedEditorParts | null>(null);

export const NestedEditorProvider = ({
  parts,
  children,
}: {
  readonly parts: NestedEditorParts;
  readonly children: ReactNode;
}) => <NestedEditorContext value={parts}>{children}</NestedEditorContext>;

export const useNestedEditor = () => useContext(NestedEditorContext);
