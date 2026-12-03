import { NodeApi, PointApi, RangeApi, TextApi } from "platejs";
import type {
  DecoratedRange,
  Path,
  PluginConfig,
  Point,
  RangeRef,
  SlateEditor,
  TRange,
} from "platejs";
import { createPlatePlugin, createTPlatePlugin } from "platejs/react";

import { findTextOffsets } from "@repo/editor/headless/knowledge/text-matches";
import type { TextMatchOptions } from "@repo/editor/headless/knowledge/text-matches";

import { editorShortcutFor } from "@repo/editor/editor-shortcuts";
import type { EditorShortcut } from "@repo/editor/editor-shortcuts";
import { reveal } from "@repo/editor/scroll-reveal";

export type FindBarShortcutAction = "find-next" | "find-previous" | "open-replace" | "replace-all";

export const REPLACE_ALL_SHORTCUT: EditorShortcut<FindBarShortcutAction> = {
  action: "replace-all",
  hotkey: "mod+enter",
  label: "Replace all",
};

export const FIND_BAR_SHORTCUTS: readonly EditorShortcut<FindBarShortcutAction>[] = [
  { action: "find-next", hotkey: "mod+g", label: "Next match" },
  { action: "find-previous", hotkey: "mod+shift+g", label: "Previous match" },
  { action: "open-replace", hotkey: "mod+alt+f", label: "Find and replace" },
  REPLACE_ALL_SHORTCUT,
];

const FIELD_MATCHING: TextMatchOptions = { caseSensitive: false, wholeWord: false };

interface FindSearch {
  query: string;
  options: TextMatchOptions;
}

interface FindBarOptions {
  open: boolean;
  search: FindSearch;
  active: RangeRef | null;
  replace: string;
  replaceOpen: boolean;
}

export const FindBarPlugin = createTPlatePlugin<PluginConfig<"findBar", FindBarOptions>>({
  key: "findBar",
  options: {
    active: null,
    open: false,
    replace: "",
    replaceOpen: false,
    search: { options: FIELD_MATCHING, query: "" },
  },
});

export const getFindBarState = (editor: SlateEditor) => editor.getOptions(FindBarPlugin);

export const setFindBar = (editor: SlateEditor, next: Partial<FindBarOptions>) => {
  const previous = getFindBarState(editor);
  editor.setOptions(FindBarPlugin, next);
  const current = getFindBarState(editor);

  if (current.active !== previous.active) {
    previous.active?.unref();
  }

  if (
    current.open !== previous.open ||
    current.search !== previous.search ||
    current.active !== previous.active
  ) {
    editor.api.redecorate();
  }
};

const trackMatch = (editor: SlateEditor, match: TRange | undefined) =>
  match === undefined ? null : editor.api.rangeRef(match, { affinity: "inward" });

const leafMatches = (text: string, path: Path, search: FindSearch) =>
  findTextOffsets(text, search.query, search.options).map(({ offset, length }) => ({
    anchor: { offset, path },
    focus: { offset: offset + length, path },
  }));

export const searchMatches = (editor: SlateEditor, search: FindSearch) => {
  if (search.query === "") {
    return [] satisfies TRange[];
  }

  const matches: TRange[] = [];

  for (const [node, path] of editor.api.nodes({ at: [], match: (n) => TextApi.isText(n) })) {
    matches.push(...leafMatches(NodeApi.string(node), path, search));
  }

  return matches;
};

export const activeIndexIn = (matches: readonly TRange[], active: TRange | null) =>
  active === null ? -1 : matches.findIndex((match) => RangeApi.equals(match, active));

const resumeIndex = (matches: readonly TRange[], from: Point | null) => {
  if (from === null) {
    return 0;
  }

  const index = matches.findIndex((match) => !PointApi.isBefore(match.anchor, from));

  return index === -1 ? 0 : index;
};

const scrollToMatch = (editor: SlateEditor, match: TRange) => {
  try {
    const domRange = editor.api.toDOMRange(match);
    const container = domRange?.startContainer;
    const target = container instanceof Element ? container : (container?.parentElement ?? null);

    if (target !== null) {
      reveal(target, "center");
    }

    return true;
  } catch {
    return false;
  }
};

const activate = (editor: SlateEditor, match: TRange | undefined) => {
  setFindBar(editor, { active: trackMatch(editor, match) });

  if (match !== undefined) {
    scrollToMatch(editor, match);
  }
};

export const openFindBar = (editor: SlateEditor, options?: { replace?: boolean }) => {
  const state = getFindBarState(editor);
  const [first] = searchMatches(editor, state.search);
  setFindBar(editor, {
    active: trackMatch(editor, first),
    open: true,
    replaceOpen: options?.replace ?? state.replaceOpen,
  });
};

const hideFindBar = (editor: SlateEditor) => {
  setFindBar(editor, { active: null, open: false });
};

export const closeFindBar = (editor: SlateEditor) => {
  hideFindBar(editor);
  editor.tf.focus();
};

const wrap = (index: number, length: number) => (index + length) % length;

export const cycleFindMatch = (editor: SlateEditor, direction: 1 | -1) => {
  const { active, search } = getFindBarState(editor);
  const matches = searchMatches(editor, search);

  if (matches.length === 0) {
    setFindBar(editor, { active: null });

    return;
  }

  const from = active?.current ?? null;
  const current = activeIndexIn(matches, from);
  let next = wrap(current + direction, matches.length);

  if (current === -1) {
    const resume = resumeIndex(matches, from?.anchor ?? null);
    next = direction === 1 ? resume : wrap(resume - 1, matches.length);
  }

  activate(editor, matches[next]);
};

export const setFindQuery = (editor: SlateEditor, query: string) => {
  const search: FindSearch = { options: FIELD_MATCHING, query };
  const [first] = searchMatches(editor, search);
  setFindBar(editor, { active: trackMatch(editor, first), search });
};

export const jumpToFindMatch = (
  editor: SlateEditor,
  query: string,
  ordinal: number,
  options: TextMatchOptions = FIELD_MATCHING,
) => {
  const search: FindSearch = { options, query };
  const matches = searchMatches(editor, search);
  const match = matches[Math.min(ordinal, matches.length - 1)];
  setFindBar(editor, { active: trackMatch(editor, match), open: true, search });

  if (match !== undefined) {
    scrollToMatch(editor, match);
  }
};

export const setReplaceText = (editor: SlateEditor, replace: string) => {
  setFindBar(editor, { replace });
};

export const replaceActiveMatch = (editor: SlateEditor) => {
  const { active, replace, search } = getFindBarState(editor);
  const matches = searchMatches(editor, search);
  const from = active?.current ?? null;
  const target = matches[activeIndexIn(matches, from)];

  if (target === undefined) {
    activate(editor, matches[resumeIndex(matches, from?.anchor ?? null)]);

    return;
  }

  const written = editor.api.pointRef(target.focus, { affinity: "forward" });
  editor.tf.insertText(replace, { at: target });
  const after = written.unref();
  const remaining = searchMatches(editor, search);
  activate(editor, remaining[resumeIndex(remaining, after)]);
};

export const replaceAllMatches = (editor: SlateEditor) => {
  const { replace, search } = getFindBarState(editor);
  const matches = searchMatches(editor, search);
  editor.tf.withoutNormalizing(() => {
    for (const match of matches.toReversed()) {
      editor.tf.insertText(replace, { at: match });
    }
  });
  setFindBar(editor, { active: null });

  return matches.length;
};

export const FindMatchPlugin = createPlatePlugin({
  decorate: ({ editor, entry: [node, path] }) => {
    const { active, open, search } = getFindBarState(editor);

    if (!open || !TextApi.isText(node)) {
      return;
    }

    const current = active?.current ?? null;

    const ranges = leafMatches(node.text, path, search).map((match) => {
      const range: DecoratedRange & { findMatch: true; findActive?: true } = {
        ...match,
        findMatch: true,
      };

      if (current !== null && RangeApi.equals(match, current)) {
        range.findActive = true;
      }

      return range;
    });

    return ranges.length > 0 ? ranges : undefined;
  },
  key: "findMatch",
  node: { isLeaf: true },
});

export const FindBarKit = [
  FindMatchPlugin,
  FindBarPlugin.extend({
    handlers: {
      onKeyDown: ({ editor, event }) => {
        const row = editorShortcutFor(FIND_BAR_SHORTCUTS, event);

        if (row === null || row.action === "replace-all") {
          return;
        }

        event.preventDefault();

        if (row.action === "open-replace") {
          openFindBar(editor, { replace: true });

          return;
        }

        if (!getFindBarState(editor).open) {
          openFindBar(editor);

          return;
        }

        cycleFindMatch(editor, row.action === "find-previous" ? -1 : 1);
      },
    },
  }),
];
