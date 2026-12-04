import { useRef, useState } from "react";
import { getLinkAttributes, unwrapLink } from "@platejs/link";
import {
  LinkExternal01 as ExternalLinkIcon,
  Pencil01 as PencilIcon,
  LinkBroken01 as Unlink2Icon,
} from "@untitledui/icons";
import { PlateElement, useEditorRef, useElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { isImeComposing } from "@repo/ui/lib/ime";
import { Button } from "@repo/ui/components/button";
import { Popover, PopoverContent } from "@repo/ui/components/popover";

import { openExternalUrl } from "@repo/editor/lib/open-external-url";
import { isWebUrl } from "@repo/contract/items/item-url";
import { stringProp } from "@repo/editor/headless/node-props";
import { useFrozen } from "@repo/editor/nodes/rich-block-lock";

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

const LinkPopoverBody = ({
  onApply,
  onRemove,
  url,
}: {
  url: string;
  onApply: (next: string) => void;
  onRemove: () => void;
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <div className="flex items-center gap-0.5">
        <span className="max-w-56 truncate px-1.5 text-body text-muted-foreground" title={url}>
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
          }}
        >
          <PencilIcon />
        </PopoverButton>
        <PopoverButton title="Remove link" onClick={onRemove}>
          <Unlink2Icon />
        </PopoverButton>
      </div>
    );
  }

  const apply = () => {
    onApply(draft);
  };

  return (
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
            apply();
          }

          if (e.key === "Escape") {
            setDraft(null);
          }
        }}
        placeholder="https://…"
        className="h-7 w-56 bg-transparent px-1.5 text-body outline-none placeholder:text-muted-foreground"
      />
      <button
        type="button"
        onClick={apply}
        className="flex items-center rounded-md px-2 py-1 text-body text-primary transition-colors hover:bg-primary/10"
      >
        Apply
      </button>
    </div>
  );
};

export const LinkElement = (props: PlateElementProps) => {
  const editor = useEditorRef();
  const element = useElement();
  const anchorRef = useRef<HTMLAnchorElement | null>(null);
  const frozen = useFrozen();
  const { open, setOpen } = useEditPopover();

  const url = stringProp(element, "url") ?? "";

  const closeToNote = () => {
    setOpen(false);
    editor.tf.focus();
  };

  const applyUrl = (draft: string) => {
    const next = draft.trim();
    const at = editor.api.findPath(element);

    if (next && at) {
      editor.tf.setNodes({ url: next }, { at });
    }

    closeToNote();
  };

  const removeLink = () => {
    const at = editor.api.findPath(element);

    if (at) {
      unwrapLink(editor, { at });
    }

    closeToNote();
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

          if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) {
            return;
          }

          if (frozen) {
            openExternalUrl(url);
          } else {
            setOpen(true);
          }
        },
      }}
    >
      {props.children}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverContent anchor={anchorRef} side="bottom" align="start" className="p-1">
          <LinkPopoverBody url={url} onApply={applyUrl} onRemove={removeLink} />
        </PopoverContent>
      </Popover>
    </PlateElement>
  );
};
