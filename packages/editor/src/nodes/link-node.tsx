import { useRef, useState } from "react";
import { getLinkAttributes, unwrapLink } from "@platejs/link";
import {
  LinkExternal01 as ExternalLinkIcon,
  Pencil01 as PencilIcon,
  LinkBroken01 as Unlink2Icon,
} from "@untitledui/icons";
import { PlateElement, useEditorRef, useElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { cn } from "@repo/ui/lib/cn";
import { isImeComposing } from "@repo/ui/lib/ime";
import { Button } from "@repo/ui/components/button";
import { Popover, PopoverContent } from "@repo/ui/components/popover";

import { openExternalUrl } from "@repo/editor/lib/open-external-url";
import { isWebUrl } from "@repo/contract/items/item-url";
import { stringProp } from "@repo/editor/headless/node-props";

import { useEditPopover } from "./edit-popover.ts";

const PopoverButton = ({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) => (
  <Button
    variant="ghost"
    size="icon-compact"
    title={title}
    onClick={onClick}
    className="rounded-md text-muted-foreground hover:text-foreground"
  >
    {children}
  </Button>
);

export const LinkElement = (props: PlateElementProps) => {
  const editor = useEditorRef();
  const element = useElement();
  const anchorRef = useRef<HTMLAnchorElement | null>(null);
  const { open, setOpen } = useEditPopover();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const url = stringProp(element, "url") ?? "";

  const close = () => {
    setOpen(false);
    setEditing(false);
  };

  const applyDraft = () => {
    const next = draft.trim();
    const at = editor.api.findPath(element);

    if (next && at) {
      editor.tf.setNodes({ url: next }, { at });
    }

    close();
    editor.tf.focus();
  };

  const removeLink = () => {
    const at = editor.api.findPath(element);

    if (at) {
      unwrapLink(editor, { at });
    }

    close();
    editor.tf.focus();
  };

  return (
    <PlateElement
      {...props}
      ref={anchorRef}
      as="a"
      className="cursor-pointer"
      attributes={{
        ...props.attributes,
        ...getLinkAttributes(editor, { children: element.children, type: element.type, url }),
        onClick: (event: React.MouseEvent) => {
          event.preventDefault();
          setOpen(true);
        },
      }}
    >
      {props.children}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);

          if (!next) {
            setEditing(false);
          }
        }}
      >
        <PopoverContent anchor={anchorRef} side="bottom" align="start" className="p-1">
          {editing ? (
            <div className="flex items-center gap-1">
              <input
                autoFocus
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (isImeComposing(e)) {
                    return;
                  }

                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyDraft();
                  }

                  if (e.key === "Escape") {
                    setEditing(false);
                  }
                }}
                placeholder="https://…"
                className="h-7 w-56 bg-transparent px-1.5 text-body outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={applyDraft}
                className="flex items-center rounded-md px-2 py-1 text-body text-primary transition-colors hover:bg-primary/10"
              >
                Apply
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-0.5">
              <span
                className={cn("max-w-56 truncate px-1.5 text-body text-muted-foreground")}
                title={url}
              >
                {url}
              </span>
              {isWebUrl(url) && (
                <PopoverButton
                  title="Open link"
                  onClick={() => {
                    openExternalUrl(url);
                  }}
                >
                  <ExternalLinkIcon />
                </PopoverButton>
              )}
              <PopoverButton
                title="Edit link"
                onClick={() => {
                  setDraft(url);
                  setEditing(true);
                }}
              >
                <PencilIcon />
              </PopoverButton>
              <PopoverButton title="Remove link" onClick={removeLink}>
                <Unlink2Icon />
              </PopoverButton>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </PlateElement>
  );
};
