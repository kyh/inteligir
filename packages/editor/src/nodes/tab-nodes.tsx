import { createContext, useContext, useMemo, useState } from "react";
import { ElementApi, KEYS } from "platejs";
import type { TElement } from "platejs";
import { PlateElement, useEditorRef, useElement, usePath } from "platejs/react";
import type { PlateElementProps } from "platejs/react";
import { Plus as PlusIcon, XClose as XIcon } from "@untitledui/icons";

import { Tooltip } from "@repo/ui/components/tooltip";
import { cn } from "@repo/ui/lib/cn";

import { TAB_PANEL_KEY } from "@repo/editor/headless/dialect-node-keys";
import { leaveHidden } from "@repo/editor/nodes/hidden-caret";
import { useFrozen, useRichBlocksLocked } from "@repo/editor/nodes/rich-block-lock";
import { stringProp } from "@repo/editor/headless/node-props";
import { LockedContent } from "@repo/editor/nodes/rich-block-chrome";

const ActiveTabContext = createContext(0);

const panelsOf = (element: TElement) =>
  element.children.flatMap((child, index) => {
    if (!ElementApi.isElement(child) || child.type !== TAB_PANEL_KEY) {
      return [];
    }

    return [{ index, label: stringProp(child, "label") ?? "Tab" }];
  });

export const TabGroupElement = (props: PlateElementProps) => {
  const editor = useEditorRef();
  const element = useElement();
  const path = usePath();
  const frozen = useFrozen();
  const panels = useMemo(() => panelsOf(element), [element]);
  const [active, setActive] = useState(0);
  const shown = Math.min(active, Math.max(panels.length - 1, 0));

  const show = (index: number) => {
    if (path !== undefined) {
      leaveHidden(editor, path, [...path, index]);
    }

    setActive(index);
  };

  const addPanel = () => {
    if (path === undefined) {
      return;
    }

    const index = element.children.length;

    editor.tf.insertNodes(
      {
        children: [{ children: [{ text: "" }], type: editor.getType(KEYS.p) }],
        label: `Tab ${String(panels.length + 1)}`,
        type: TAB_PANEL_KEY,
      },
      { at: [...path, index] },
    );
    show(index);
  };

  const removePanel = (index: number) => {
    if (path === undefined || panels.length <= 1) {
      return;
    }

    editor.tf.removeNodes({ at: [...path, index] });
    show(Math.max(0, shown > index ? shown - 1 : Math.min(shown, panels.length - 2)));
  };

  return (
    <PlateElement
      {...props}
      className="my-2 rounded-md border border-border"
      attributes={{ ...props.attributes, "data-tab-group": "" }}
    >
      <div
        contentEditable={false}
        className="flex items-center gap-1 border-b border-border bg-muted/40 px-1.5 py-1"
      >
        {panels.map((panel) => (
          <span key={panel.index} className="group/tab relative">
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => {
                show(panel.index);
              }}
              className={cn(
                "rounded-sm px-2 py-0.5 text-body",
                panel.index === shown
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {panel.label}
            </button>
            {!frozen && panels.length > 1 && panel.index === shown ? (
              <Tooltip content={`Remove ${panel.label}`}>
                <button
                  type="button"
                  aria-label={`Remove ${panel.label}`}
                  onMouseDown={(event) => {
                    event.preventDefault();
                  }}
                  onClick={() => {
                    removePanel(panel.index);
                  }}
                  className="absolute -top-1 -right-1 hidden size-3.5 items-center justify-center rounded-full bg-muted text-muted-foreground group-hover/tab:flex hover:text-foreground [&_svg]:size-2.5"
                >
                  <XIcon />
                </button>
              </Tooltip>
            ) : null}
          </span>
        ))}
        {frozen ? null : (
          <Tooltip content="Add tab">
            <button
              type="button"
              aria-label="Add tab"
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={addPanel}
              className="ml-auto flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-3.5"
            >
              <PlusIcon />
            </button>
          </Tooltip>
        )}
      </div>
      <ActiveTabContext value={shown}>{props.children}</ActiveTabContext>
    </PlateElement>
  );
};

export const TabPanelElement = (props: PlateElementProps) => {
  const active = useContext(ActiveTabContext);
  const locked = useRichBlocksLocked();
  const path = usePath();
  const index = path === undefined ? 0 : (path.at(-1) ?? 0);
  const label = stringProp(props.element, "label") ?? "Tab";

  return (
    <PlateElement
      {...props}
      className={cn("px-3 py-2 print:block", index === active ? "" : "hidden")}
      attributes={{ ...props.attributes, "data-tab-panel": "" }}
    >
      <div
        contentEditable={false}
        className="mb-1 hidden text-body font-semibold text-muted-foreground print:block"
      >
        {label}
      </div>
      <LockedContent locked={locked}>{props.children}</LockedContent>
    </PlateElement>
  );
};
