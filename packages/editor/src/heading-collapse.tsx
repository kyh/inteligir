import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { createPlatePlugin, useEditorRef, useEditorSelector } from "platejs/react";
import type { RenderNodeWrapper } from "platejs/react";
import { ChevronDown as ChevronDownIcon } from "@untitledui/icons";
import { useStore } from "zustand";
import { shallow } from "zustand/shallow";

import { Tooltip } from "@repo/ui/components/tooltip";
import { cn } from "@repo/ui/lib/cn";

import { NO_FOLDS, derive, foldsStore, toggleFold } from "@repo/editor/heading-folds";
import { blockId } from "@repo/editor/headless/node-props";
import type { Derived } from "@repo/editor/heading-folds";
import { OpenItemPlugin } from "@repo/editor/open-item";
import { HEADING_RANK } from "@repo/editor/toc-outline";

const sameDerived = (a: Derived | null, b: Derived | null) => {
  if (a === null || b === null) {
    return a === b;
  }

  return a.itemId === b.itemId && a.folded === b.folded && shallow(a.hidden, b.hidden);
};

const DerivedContext = createContext<Derived | null>(null);

const CollapseProvider = ({ children }: { children: ReactNode }) => {
  const itemId = useEditorRef().getOption(OpenItemPlugin, "itemId");

  const folded = useStore(foldsStore, (folds) =>
    itemId === null ? NO_FOLDS : (folds[itemId] ?? NO_FOLDS),
  );

  const derived = useEditorSelector(
    (editor) => (itemId === null ? null : derive(editor.children, itemId, folded)),
    [itemId, folded],
    { equalityFn: sameDerived },
  );

  return <DerivedContext value={derived}>{children}</DerivedContext>;
};

const CollapsibleBlock = ({
  id,
  isHeading,
  children,
}: {
  id: string;
  isHeading: boolean;
  children: ReactNode;
}) => {
  const editor = useEditorRef();
  const derived = useContext(DerivedContext);
  const isHidden = derived?.hidden.has(id) === true;

  if (derived === null || !isHeading) {
    return <div className={cn(isHidden && "hidden")}>{children}</div>;
  }

  const { itemId } = derived;
  const isCollapsed = derived.folded.includes(id);

  return (
    <div className={cn("group/heading relative", isHidden && "hidden")}>
      <Tooltip content={isCollapsed ? "Expand section" : "Collapse section"}>
        <button
          type="button"
          contentEditable={false}
          aria-label={isCollapsed ? "Expand section" : "Collapse section"}
          aria-expanded={!isCollapsed}
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          onClick={() => {
            toggleFold(itemId, id, editor.children);
          }}
          className={cn(
            "absolute top-1/2 -left-6 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-transform select-none hover:bg-accent [&_svg]:size-3.5",
            isCollapsed ? "-rotate-90 opacity-100" : "opacity-0 group-hover/heading:opacity-100",
          )}
        >
          <ChevronDownIcon />
        </button>
      </Tooltip>
      {children}
    </div>
  );
};

const CollapseWrapper: RenderNodeWrapper = ({ element, path }) => {
  const id = blockId(element);

  if (path.length !== 1 || id === undefined) {
    return;
  }

  const isHeading = HEADING_RANK.has(element.type);

  return function CollapsibleBlockWrapper({ children }) {
    return (
      <CollapsibleBlock id={id} isHeading={isHeading}>
        {children}
      </CollapsibleBlock>
    );
  };
};

export const HeadingCollapseKit = [
  createPlatePlugin({
    key: "headingCollapse",
    render: {
      aboveEditable: ({ children }) => <CollapseProvider>{children}</CollapseProvider>,
      aboveNodes: CollapseWrapper,
    },
  }),
];
