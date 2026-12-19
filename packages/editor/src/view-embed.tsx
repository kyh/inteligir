import { createContext, useContext } from "react";
import type { ReactNode } from "react";

type DrawView = (viewId: string) => ReactNode;

const ViewEmbedContext = createContext<DrawView | null>(null);

/** Gives notes the app's own view code, to draw a linked view in place. */
export const ViewEmbedProvider = ({
  draw,
  children,
}: {
  readonly draw: DrawView;
  readonly children: ReactNode;
}) => <ViewEmbedContext value={draw}>{children}</ViewEmbedContext>;

export const useDrawView = () => useContext(ViewEmbedContext);
