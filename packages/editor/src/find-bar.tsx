import { useEffect, useRef } from "react";
import {
  ChevronRight as ChevronRightIcon,
  SwitchHorizontal01 as ReplaceIcon,
  SearchMd as SearchIcon,
  XClose as XIcon,
} from "@untitledui/icons";
import {
  PlateLeaf,
  useEditorReadOnly,
  useEditorRef,
  useEditorSelector,
  usePluginOption,
} from "platejs/react";
import type { PlateLeafProps } from "platejs/react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import type { TextMatchOptions } from "@repo/editor/headless/knowledge/text-matches";
import { Popover, PopoverContent } from "@repo/ui/components/popover";
import { Tooltip } from "@repo/ui/components/tooltip";
import { cn } from "@repo/ui/lib/cn";
import { isImeComposing } from "@repo/ui/lib/ime";
import { platformShortcutModifier, spellHotkey } from "@repo/ui/lib/hotkey-spelling";

import { editorShortcutFor } from "@repo/editor/editor-shortcuts";
import {
  activeIndexIn,
  closeFindBar,
  cycleFindMatch,
  FIND_BAR_SHORTCUTS,
  FindBarPlugin,
  REPLACE_ALL_SHORTCUT,
  replaceActiveMatch,
  replaceAllMatches,
  searchMatches,
  setFindBar,
  setFindQuery,
  setReplaceText,
} from "@repo/editor/find-bar-kit";

const OPTION_CHIPS: readonly { readonly option: keyof TextMatchOptions; readonly label: string }[] =
  [
    { label: "Match case", option: "caseSensitive" },
    { label: "Whole word", option: "wholeWord" },
  ];

const anchorStore = createStore<HTMLElement | null>()(() => null);

export const setFindBarAnchor = (element: HTMLElement | null) => {
  anchorStore.setState(element, true);
};

export const FindMatchLeaf = (props: PlateLeafProps) => (
  <PlateLeaf
    {...props}
    as="span"
    className={cn(
      "rounded-[2px]",
      props.leaf.findActive === true
        ? "bg-orange-400/60 text-foreground"
        : "bg-yellow-300/40 dark:bg-yellow-500/25",
    )}
  >
    {props.children}
  </PlateLeaf>
);

const BAR_BUTTON_CLASS =
  "shrink-0 rounded-sm p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40 [&_svg]:size-3.5";

interface FindCounter {
  count: number;
  index: number;
}

const sameCounter = (a: FindCounter, b: FindCounter) => a.count === b.count && a.index === b.index;

const OpenFindBar = () => {
  const editor = useEditorRef();
  const search = usePluginOption(FindBarPlugin, "search");
  const shownChips = OPTION_CHIPS.filter(({ option }) => search.options[option]);
  const active = usePluginOption(FindBarPlugin, "active");
  const replace = usePluginOption(FindBarPlugin, "replace");
  const replaceOffered = !useEditorReadOnly();
  const replaceOpen = usePluginOption(FindBarPlugin, "replaceOpen") && replaceOffered;
  const anchor = useStore(anchorStore);
  const inputRef = useRef<HTMLInputElement>(null);

  const counter = useEditorSelector(
    (current) => {
      const matches = searchMatches(current, search);

      return {
        count: matches.length,
        index: activeIndexIn(matches, active?.current ?? null),
      } satisfies FindCounter;
    },
    [search, active],
    { equalityFn: sameCounter },
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const canReplace = counter.count > 0;

  const onEscape = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape") {
      return false;
    }

    event.preventDefault();
    closeFindBar(editor);

    return true;
  };

  const body = (
    <>
      <div className="flex items-center gap-1.5">
        {replaceOffered ? (
          <Tooltip content="Toggle replace">
            <button
              type="button"
              aria-label="Toggle replace"
              aria-expanded={replaceOpen}
              onClick={() => {
                setFindBar(editor, { replaceOpen: !replaceOpen });
              }}
              className={BAR_BUTTON_CLASS}
            >
              <ChevronRightIcon
                className={cn("transition-transform", replaceOpen && "rotate-90")}
              />
            </button>
          </Tooltip>
        ) : null}
        <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          aria-label="Find"
          placeholder="Find…"
          value={search.query}
          onChange={(event) => {
            setFindQuery(editor, event.target.value);
          }}
          onKeyDown={(event) => {
            if (isImeComposing(event)) {
              return;
            }

            if (onEscape(event)) {
              return;
            }

            const row = editorShortcutFor(FIND_BAR_SHORTCUTS, event);

            if (
              event.key === "Enter" ||
              row?.action === "find-next" ||
              row?.action === "find-previous"
            ) {
              event.preventDefault();
              cycleFindMatch(editor, event.shiftKey ? -1 : 1);
            }
          }}
          className="w-40 bg-transparent text-subtitle outline-none placeholder:text-muted-foreground"
        />
        {shownChips.map(({ label, option }) => (
          <Tooltip key={option} content="Match any case, anywhere in a word">
            <button
              type="button"
              onClick={() => {
                setFindQuery(editor, search.query);
              }}
              className="shrink-0 rounded-sm bg-accent px-1 text-caption text-accent-foreground hover:bg-accent/70"
            >
              {label}
            </button>
          </Tooltip>
        ))}
        <span className="shrink-0 text-body tabular-nums text-muted-foreground">
          {counter.count === 0 ? "0/0" : `${counter.index + 1}/${counter.count}`}
        </span>
        <Tooltip content="Close find bar">
          <button
            type="button"
            aria-label="Close find bar"
            onClick={() => {
              closeFindBar(editor);
            }}
            className={BAR_BUTTON_CLASS}
          >
            <XIcon />
          </button>
        </Tooltip>
      </div>
      {replaceOpen ? (
        <div className="flex items-center gap-1.5 pl-6">
          <ReplaceIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            aria-label="Replace with"
            placeholder="Replace with"
            value={replace}
            onChange={(event) => {
              setReplaceText(editor, event.target.value);
            }}
            onKeyDown={(event) => {
              if (isImeComposing(event)) {
                return;
              }

              if (onEscape(event)) {
                return;
              }

              if (editorShortcutFor(FIND_BAR_SHORTCUTS, event)?.action === "replace-all") {
                event.preventDefault();
                replaceAllMatches(editor);

                return;
              }

              if (event.key === "Enter") {
                event.preventDefault();
                replaceActiveMatch(editor);
              }
            }}
            className="w-40 bg-transparent text-subtitle outline-none placeholder:text-muted-foreground"
          />
          <Tooltip content="Replace (Enter)">
            <button
              type="button"
              aria-label="Replace"
              disabled={!canReplace}
              onClick={() => {
                replaceActiveMatch(editor);
              }}
              className={cn(BAR_BUTTON_CLASS, "px-1 text-body")}
            >
              Replace
            </button>
          </Tooltip>
          <Tooltip
            content={`${REPLACE_ALL_SHORTCUT.label} (${spellHotkey(REPLACE_ALL_SHORTCUT.hotkey, platformShortcutModifier())})`}
          >
            <button
              type="button"
              aria-label={REPLACE_ALL_SHORTCUT.label}
              disabled={!canReplace}
              onClick={() => {
                replaceAllMatches(editor);
              }}
              className={cn(BAR_BUTTON_CLASS, "px-1 text-body")}
            >
              All
            </button>
          </Tooltip>
        </div>
      ) : null}
    </>
  );

  return (
    <Popover
      open
      onOpenChange={(next) => {
        if (!next) {
          closeFindBar(editor);
        }
      }}
    >
      <PopoverContent
        anchor={anchor}
        align="end"
        side="bottom"
        sideOffset={6}
        className="w-auto gap-1 rounded-md p-0 px-2 py-1 print:hidden"
        initialFocus={inputRef}
      >
        {body}
      </PopoverContent>
    </Popover>
  );
};

export const FindBar = () => {
  const open = usePluginOption(FindBarPlugin, "open");

  return open ? <OpenFindBar /> : null;
};
