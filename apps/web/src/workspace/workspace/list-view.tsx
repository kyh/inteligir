import { shownTitle } from "@repo/contract/files/file-name";
import type { FileKind } from "@repo/contract/files/file-kind";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { ListSettings, PropertyValue } from "@repo/contract/workspace/workspace-file";
import { groupsOf } from "@repo/contract/workspace/list-settings";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { cn } from "@repo/ui/lib/cn";
import { platformShortcutModifier } from "@repo/ui/lib/hotkey-spelling";
import { formatCount } from "@repo/ui/lib/plural";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ChevronRight as ChevronRightIcon,
  DotsHorizontal as EllipsisIcon,
  File01 as FileIcon,
  File04 as FileTextIcon,
  Folder as FolderIcon,
  Globe01 as GlobeIcon,
  Image01 as ImageIcon,
  Link01 as LinkIcon,
  MusicNote01 as MusicIcon,
  Play as PlayIcon,
  Plus as PlusIcon,
} from "@untitledui/icons";
import type { IconComponent } from "@repo/ui/lib/icon";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { z } from "zod";

import { useWorkspaceQueries, useWorkspaceWrites } from "../cloud/workspace-context.tsx";
import { shortcutFor } from "../shortcuts.ts";
import { TopBar } from "../top-bar.tsx";
import { ListProperties } from "./list-properties.tsx";
import { useWorkspaceCommands } from "./workspace-commands-context.tsx";
import { ownScopeOnly } from "./listing.ts";
import type { ListingStanding } from "./listing.ts";
import type { ListedFile } from "@repo/client/workspace-queries";
import { Unanswered } from "../cloud/needs-connection.tsx";

const KIND_ICONS = {
  audio: MusicIcon,
  file: FileIcon,
  folder: FolderIcon,
  html: GlobeIcon,
  image: ImageIcon,
  url: LinkIcon,
  md: FileTextIcon,
  pdf: FileTextIcon,
  video: PlayIcon,
} satisfies Record<FileKind, IconComponent>;

const NO_PROPERTIES: ListSettings = { groupBy: null, properties: [] };

const NO_ROWS: readonly ListedFile[] = [];

const SKELETON_ROWS = ["a", "b", "c"] as const;

const DRAG_TYPE = "application/x-inteligir-file";

const words = z.string();

const valueText = (value: PropertyValue | undefined) => {
  if (value === undefined) {
    return null;
  }

  const read = words.safeParse(value);

  return read.success ? read.data : JSON.stringify(value);
};

const hostOf = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

const listRowsInOrder = (list: ListSettings, rows: readonly ListedFile[]) =>
  groupsOf(
    list,
    rows.map((row) => ({ properties: row.fields.properties, row })),
  ).map(({ files, option }) => ({ option, rows: files.map(({ row }) => row) }));

const groupLabel = (list: ListSettings, option: string | null) =>
  option ?? (list.groupBy === null ? "Everything" : `No ${list.groupBy}`);

interface Placing {
  readonly list: ListSettings;
  readonly find: (id: string) => ListedFile | undefined;
  readonly place: (row: ListedFile, option: string | null) => void;
}

const RowChips = ({ list, row }: { readonly list: ListSettings; readonly row: ListedFile }) => (
  <span className="flex min-w-0 shrink items-center gap-1 overflow-hidden">
    {list.properties.flatMap((property) => {
      if (property.name === list.groupBy) {
        return [];
      }

      const text = valueText(row.fields.properties[property.name]);

      if (text === null || text === "") {
        return [];
      }

      return [<Badge key={property.name}>{property.type === "url" ? hostOf(text) : text}</Badge>];
    })}
  </span>
);

const ListRow = ({
  row,
  open,
  placing,
}: {
  readonly row: ListedFile;
  readonly open: boolean;
  readonly placing: Placing;
}) => {
  const commands = useWorkspaceCommands();
  const Icon = KIND_ICONS[row.fields.kind];
  const title = shownTitle(row.card.title);
  const { groupBy } = placing.list;

  const options =
    placing.list.properties.find(
      (property) => property.name === groupBy && property.type === "select",
    ) ?? null;

  return (
    <li
      className={cn(
        "group/list-row relative flex h-8 items-center gap-1 rounded-xl pr-1 transition-colors duration-80 hover:bg-accent",
        open ? "bg-accent" : "",
      )}
      data-list-row={row.id}
    >
      <button
        type="button"
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData(DRAG_TYPE, row.id);
          event.dataTransfer.effectAllowed = "move";
        }}
        aria-current={open ? "page" : undefined}
        className="flex h-full min-w-0 flex-1 items-center gap-2 px-2 text-left outline-none"
        onClick={() => {
          commands.openFile(row.id);
        }}
      >
        <Icon size={14} strokeWidth={1.5} className="shrink-0 text-muted-foreground" />
        <span className="min-w-0 truncate text-body">{title}</span>
        <RowChips list={placing.list} row={row} />
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              size="icon"
              variant="ghost"
              className="size-6 shrink-0 opacity-0 group-hover/list-row:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100"
              aria-label={`More for ${title}`}
            />
          }
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {options?.type === "select" ? (
            <>
              <DropdownMenuRadioGroup
                value={valueText(row.fields.properties[options.name]) ?? ""}
                onValueChange={(value) => {
                  const picked = words.safeParse(value);

                  if (picked.success) {
                    placing.place(row, picked.data === "" ? null : picked.data);
                  }
                }}
              >
                {options.options.map(({ name }) => (
                  <DropdownMenuRadioItem key={name} value={name}>
                    {name}
                  </DropdownMenuRadioItem>
                ))}
                <DropdownMenuRadioItem value="">No {options.name}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuItem
            onClick={() => {
              commands.openFile(row.id);
            }}
          >
            Open
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              commands.remove({ ids: [row.id], kind: "ids" });
            }}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
};

const ListGroup = ({
  option,
  rows,
  openFile,
  placing,
  grouped,
  onNew,
}: {
  readonly option: string | null;
  readonly rows: readonly ListedFile[];
  readonly openFile: string | null;
  readonly placing: Placing;
  readonly grouped: boolean;
  readonly onNew: (option: string | null) => void;
}) => {
  const [closed, setClosed] = useState(false);
  const [over, setOver] = useState(false);
  const section = useRef<HTMLElement>(null);
  const label = groupLabel(placing.list, option);

  const dropped = useEffectEvent((id: string) => {
    const row = placing.find(id);

    if (row !== undefined && !rows.some((held) => held.id === id)) {
      placing.place(row, option);
    }
  });

  useEffect(() => {
    const target = section.current;

    if (target === null || !grouped) {
      return;
    }

    const carries = (event: DragEvent) => event.dataTransfer?.types.includes(DRAG_TYPE) === true;

    const controller = new AbortController();
    const { signal } = controller;

    target.addEventListener(
      "dragover",
      (event) => {
        if (carries(event)) {
          event.preventDefault();
          setOver(true);
        }
      },
      { signal },
    );
    target.addEventListener(
      "dragleave",
      () => {
        setOver(false);
      },
      { signal },
    );
    target.addEventListener(
      "drop",
      (event) => {
        setOver(false);

        if (carries(event)) {
          event.preventDefault();
          dropped(event.dataTransfer?.getData(DRAG_TYPE) ?? "");
        }
      },
      { signal },
    );

    return () => {
      controller.abort();
    };
  }, [grouped]);

  return (
    <section
      ref={section}
      aria-label={label}
      data-list-group={option ?? ""}
      className={cn(
        "flex flex-col gap-0.5 rounded-2xl p-1 transition-colors duration-80",
        over ? "bg-accent/60" : "",
      )}
    >
      {grouped ? (
        <div className="flex h-7 items-center gap-1 px-1">
          <button
            type="button"
            aria-expanded={!closed}
            className="flex min-w-0 items-center gap-1.5 rounded-lg px-1 text-caption text-muted-foreground outline-none hover:text-foreground"
            onClick={() => {
              setClosed(!closed);
            }}
          >
            <ChevronRightIcon
              size={12}
              strokeWidth={1.5}
              className={cn("transition-transform duration-80", closed ? "" : "rotate-90")}
            />
            <span className="truncate">{label}</span>
            <span className="tabular-nums">{formatCount(rows.length)}</span>
          </button>
          <span className="h-px flex-1 bg-border" />
          <Button
            size="icon"
            variant="ghost"
            className="size-6"
            aria-label={`New note in ${label}`}
            onClick={() => {
              onNew(option);
            }}
          >
            <PlusIcon />
          </Button>
        </div>
      ) : null}
      {closed ? null : (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {rows.map((row) => (
            <ListRow key={row.id} row={row} open={openFile === row.id} placing={placing} />
          ))}
        </ul>
      )}
    </section>
  );
};

const Empty = () => (
  <div className="flex flex-col items-center justify-center gap-1 p-8 text-center">
    <p className="m-0 text-subtitle font-semibold">This list is empty</p>
    <p className="m-0 text-body text-muted-foreground">
      Add a note, or move files here, and they show in its groups.
    </p>
  </div>
);

const Skeleton = () => (
  <div className="flex flex-col gap-0.5 p-1" aria-busy>
    {SKELETON_ROWS.map((key) => (
      <div key={key} className="flex h-8 items-center px-2">
        <div className="h-3 w-2/5 animate-pulse rounded bg-muted" />
      </div>
    ))}
  </div>
);

export interface ListViewProps {
  readonly listId: string;
  readonly listing: ListingStanding;
  readonly openFile: string | null;
}

export const ListView = ({ listId, listing, openFile }: ListViewProps) => {
  const standing = ownScopeOnly(listing);
  const rows = standing.kind === "answered" ? standing.data.files : NO_ROWS;
  const total = standing.kind === "answered" ? standing.data.total : null;
  const commands = useWorkspaceCommands();
  const queries = useWorkspaceQueries();
  const writes = useWorkspaceWrites();
  const writeFields = useMutation(writes.writeFields());
  const listFile = useQuery(queries.file(listId)).data;
  const list = listFile?.fields.list ?? NO_PROPERTIES;
  const title = listFile === undefined ? "" : shownTitle(listFile.card.title);
  const groups = listRowsInOrder(list, rows);
  const ordered = groups.flatMap((group) => group.rows);
  const grouped = list.groupBy !== null;
  const byId = new Map(rows.map((row) => [row.id, row]));
  const modifier = platformShortcutModifier();

  const groupOp = (held: PropertyValue | undefined, option: string | null) => {
    if (list.groupBy === null) {
      return null;
    }

    const op: PropertyOp = { key: list.groupBy, op: "property" };

    if (held !== undefined) {
      op.base = held;
    }

    if (option !== null) {
      op.value = option;
    }

    return op;
  };

  const placing: Placing = {
    find: (id: string) => byId.get(id),
    list,
    place: (row: ListedFile, option: string | null) => {
      const held = list.groupBy === null ? undefined : row.fields.properties[list.groupBy];

      if ((valueText(held) ?? null) === option) {
        return;
      }

      const op = groupOp(held, option);

      if (op !== null) {
        void writeFields
          .mutateAsync({ fileId: row.id, opId: crypto.randomUUID(), ops: [op] })
          .catch(() => null);
      }
    },
  };

  const newNote = (option: string | null) => {
    commands.newNoteIn(listId, option === null ? null : groupOp(undefined, option));
  };

  const firstOption = grouped
    ? (groups.find(({ option }) => option !== null)?.option ?? null)
    : null;

  const step = useEffectEvent((by: number) => {
    const at = ordered.findIndex((row) => row.id === openFile);
    const next = ordered[at + by];

    if (at !== -1 && next !== undefined) {
      commands.openFile(next.id);
    }
  });

  useEffect(() => {
    if (openFile === null) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut = shortcutFor(event, "list", modifier);

      if (shortcut === null) {
        return;
      }

      event.preventDefault();
      step(shortcut.action === "next-in-list" ? 1 : -1);
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openFile, modifier]);

  const listed =
    rows.length === 0 && !grouped ? (
      <Empty />
    ) : (
      groups.map(({ option, rows: held }) => (
        <ListGroup
          key={option ?? ""}
          option={option}
          rows={held}
          openFile={openFile}
          placing={placing}
          grouped={grouped}
          onNew={newNote}
        />
      ))
    );

  return (
    <div className="flex h-full min-h-0 flex-col" data-list-view={listId}>
      <TopBar className="px-4">
        <h1 className="m-0 truncate text-title font-semibold">{title}</h1>
        {total === null ? null : (
          <span className="text-body text-muted-foreground tabular-nums">{formatCount(total)}</span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          {listFile === undefined ? null : <ListProperties listId={listId} list={list} />}
          <Button
            variant="secondary"
            onClick={() => {
              newNote(firstOption);
            }}
          >
            <PlusIcon />
            New note
          </Button>
        </div>
      </TopBar>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {standing.kind === "answered" ? (
          listed
        ) : (
          <Unanswered
            standing={standing}
            failed="This list couldn't be read."
            loading={<Skeleton />}
          />
        )}
      </div>
    </div>
  );
};
