import { shownTitle } from "@repo/contract/files/file-name";
import { isWebUrl } from "@repo/contract/files/file-url";
import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import {
  CommandDialog,
  CommandFooter,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
  CommandStatus,
} from "@repo/ui/components/command";
import type { CommandRow, CommandRowGroup } from "@repo/ui/components/command";
import { hotkeyCaps, platformShortcutModifier } from "@repo/ui/lib/hotkey-spelling";
import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { useStore } from "zustand";

import { useWorkspaceQueries, usePageWorkspace } from "../cloud/workspace-context.tsx";
import { cellStanding } from "../cloud/cell-standing.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import type { ListedFile } from "@repo/client/workspace-queries";
import { hotkeyFor } from "../shortcuts.ts";
import type { ShortcutIn } from "../shortcuts.ts";

type WindowAction = ShortcutIn<"window">["action"];

interface PaletteRow extends CommandRow {
  readonly hit?: { readonly fileId: string; readonly snippet: string } | undefined;
  readonly chord?: WindowAction | undefined;
}

const Chord = ({ action }: { action: WindowAction }) => {
  const hotkey = hotkeyFor(action);

  return hotkey === null ? null : (
    <CommandShortcut caps={hotkeyCaps(hotkey, platformShortcutModifier())} />
  );
};

const TWO_LINE_ROW = "h-auto py-1";

const twoLines = (row: PaletteRow) => row.hit !== undefined && row.hit.snippet !== "";

const RowContent = ({ row }: { row: PaletteRow }) => {
  if (row.hit !== undefined) {
    return (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{row.label}</span>
        {twoLines(row) ? (
          <span className="truncate text-caption text-muted-foreground">{row.hit.snippet}</span>
        ) : null}
      </span>
    );
  }

  return (
    <>
      {row.label}
      {row.chord === undefined ? null : <Chord action={row.chord} />}
    </>
  );
};

const searchShown = (
  typed: string,
  search: UseQueryResult<{ readonly files: readonly ListedFile[] }>,
) => {
  if (typed === "") {
    return { hits: [], said: null };
  }

  const standing = cellStanding(search);

  switch (standing.kind) {
    case "answered": {
      const hits = standing.data.files;
      const none = hits.length === 0;

      return { hits, said: none ? "Nothing in your workspace matches." : null };
    }

    case "loading": {
      return { hits: [], said: null };
    }

    case "needs-connection": {
      return { hits: [], said: NEEDS_CONNECTION };
    }

    case "missing":
    case "unreachable": {
      return {
        hits: [],
        said: refusalText(standing.error, "Your workspace couldn't be searched."),
      };
    }

    default: {
      throw new Error(`unexpected ${String(standing satisfies never)}`);
    }
  }
};

export const CommandPalette = () => {
  const { frame } = usePageWorkspace();
  const commands = useWorkspaceCommands();
  const query = useStore(frame.store, (state) => state.paletteQuery);
  const typed = query?.trim() ?? "";
  const { hits, said } = searchShown(typed, useQuery(useWorkspaceQueries().search(typed)));

  const run = (verb: () => void) => () => {
    frame.closePalette();
    verb();
  };

  const verb = (value: string, label: string, act: () => void, chord?: WindowAction) =>
    ({ chord, label, onSelect: run(act), value }) satisfies PaletteRow;

  const groups: CommandRowGroup<PaletteRow>[] = [
    ...(isWebUrl(typed)
      ? [
          {
            heading: "Save",
            items: [
              {
                action: "Save",
                label: "Save this link",
                onSelect: run(() => {
                  commands.saveLink(typed);
                }),
                value: "save-link",
              },
            ],
          },
        ]
      : []),
    ...(hits.length === 0
      ? []
      : [
          {
            heading: "Files",
            items: [
              ...hits.map(
                (hit) =>
                  ({
                    action: "Open",
                    hit: { fileId: hit.id, snippet: hit.snippet ?? "" },
                    label: shownTitle(hit.card.title),
                    onSelect: run(() => {
                      commands.openFile(hit.id, typed);
                    }),
                    value: `hit:${hit.id}`,
                  }) satisfies PaletteRow,
              ),
              {
                action: "Show",
                label: `Show every match for “${typed}”`,
                onSelect: run(() => {
                  commands.showWords(typed, { kind: "all" });
                }),
                value: "show-matches",
              } satisfies PaletteRow,
            ],
          },
        ]),
    {
      heading: "Commands",
      items: [
        verb("new-note", "New note", commands.newNote),
        verb("ask-save-link", "Save a link…", commands.askSaveLink),
        verb("ask-agent", "Ask the agent", commands.askAgent, "open-agent"),
        verb("settings", "Settings", commands.openSettings, "open-settings"),
      ],
    },
  ];

  return (
    <CommandDialog
      open={query !== null}
      onOpenChange={(next) => {
        if (next) {
          frame.openPalette();
        } else {
          frame.closePalette();
        }
      }}
      title="Search"
      description="Search the workspace, or run a command"
      query={query ?? ""}
      onQueryChange={(next) => {
        frame.typePalette(next);
      }}
      groups={groups}
    >
      <CommandInput aria-label="Search the workspace" placeholder="Search the workspace…" />
      <CommandStatus>{said}</CommandStatus>
      <CommandList>
        {groups.map((group) => (
          <CommandGroup key={group.heading} heading={group.heading}>
            {group.items.map((row) => (
              <CommandItem
                key={row.value}
                row={row}
                className={twoLines(row) ? TWO_LINE_ROW : ""}
                data-search-hit={row.hit?.fileId}
              >
                <RowContent row={row} />
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <CommandFooter />
    </CommandDialog>
  );
};
