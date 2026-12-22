import { cn } from "@repo/ui/lib/cn";
import { saveFolderOf } from "@repo/client/workspace-labels";
import { templatesOf } from "@repo/client/templates";
import type { FileKind } from "@repo/contract/files/file-kind";
import { Button } from "@repo/ui/components/button";
import { MediaCardSkeleton } from "@repo/ui/components/media-card";
import { formatCount } from "@repo/ui/lib/plural";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import { isFiltered, SAVED_WITHIN } from "@repo/contract/workspace/listing-filter";
import type { ListingFilter, SavedWithin } from "@repo/contract/workspace/listing-filter";
import { useQuery } from "@tanstack/react-query";
import {
  SwitchVertical01 as ArrowDownUpIcon,
  FilterFunnel01 as FilterIcon,
  Plus as PlusIcon,
  XClose as XIcon,
} from "@untitledui/icons";
import { useRef } from "react";

import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { WORKSPACE_SORTS } from "../prefs.ts";
import type { WorkspaceSort } from "../prefs.ts";
import { TopBar } from "../top-bar.tsx";
import { filesPayload } from "./capture/capture-payload.ts";
import { KindChips } from "./kind-chips.tsx";
import { useWorkspaceCommands } from "./workspace-commands-context.tsx";
import { WorkspaceGrid } from "./workspace-grid.tsx";
import type { WorkspaceSelectionStore } from "./workspace-selection.ts";
import type { ListingStanding } from "./listing.ts";
import { Unanswered } from "../cloud/needs-connection.tsx";
import { ViewTabs } from "../views/view-tabs.tsx";

interface WorkspaceListing {
  readonly standing: ListingStanding;
  readonly more: () => void;
}

const SKELETON_CARDS = ["a", "b", "c", "d", "e", "f"] as const;

const SORT_LABELS = {
  modified: "Last changed",
  saved: "Date saved",
  title: "Title",
} satisfies Record<WorkspaceSort, string>;

const sortNamed = (value: string) => WORKSPACE_SORTS.find((sort) => sort === value) ?? null;

export interface WorkspaceViewProps {
  readonly scope: WorkspaceScope;
  readonly title: string;
  readonly listing: WorkspaceListing;
  readonly kind: FileKind | null;
  readonly words: string | null;
  readonly filter: ListingFilter;
  readonly sort: WorkspaceSort;
  readonly onSortChange: (sort: WorkspaceSort) => void;
  readonly selection: WorkspaceSelectionStore;
}

interface EmptyWords {
  readonly title: string;
  readonly body: string;
}

const EMPTY_WORDS = {
  deleted: {
    body: "What you delete waits here until you empty it.",
    title: "Nothing deleted",
  },
  parent: {
    body: "Save a link here, add a file, or write a note.",
    title: "This folder is empty",
  },
  all: {
    body: "Save a link, add a file or write a note, and it appears here.",
    title: "Your workspace is empty",
  },
} satisfies Record<WorkspaceScope["kind"], EmptyWords>;

const AddMenu = ({ scope }: { scope: WorkspaceScope }) => {
  const commands = useWorkspaceCommands();
  const picker = useRef<HTMLInputElement | null>(null);
  const titles = useQuery(useWorkspaceQueries().titles()).data;
  const templates = titles === undefined ? [] : templatesOf(titles);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="secondary" aria-label="Add to the workspace" />}
        >
          <PlusIcon />
          Add
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => {
              commands.newNote();
            }}
          >
            New note
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              commands.askSaveLink();
            }}
          >
            Save a link…
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              picker.current?.click();
            }}
          >
            Add files…
          </DropdownMenuItem>
          {templates.length === 0 ? null : (
            <DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>From a template</DropdownMenuLabel>
              {templates.map((template) => (
                <DropdownMenuItem
                  key={template.id}
                  onClick={() => {
                    commands.newFromTemplate(template.id, saveFolderOf(scope));
                  }}
                >
                  {template.title === "" ? "Untitled" : template.title}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => {
              commands.newFolder(saveFolderOf(scope));
            }}
          >
            New folder…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        aria-label="Add files"
        onChange={(event) => {
          const files = [...(event.currentTarget.files ?? [])];
          event.currentTarget.value = "";

          if (files.length > 0) {
            commands.save(filesPayload(files));
          }
        }}
      />
    </>
  );
};

const SortMenu = ({
  sort,
  onSortChange,
}: {
  sort: WorkspaceSort;
  onSortChange: (sort: WorkspaceSort) => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger render={<Button variant="ghost" aria-label="Sort the workspace" />}>
      <ArrowDownUpIcon />
      {SORT_LABELS[sort]}
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup
        value={sort}
        onValueChange={(value) => {
          const picked = sortNamed(value);

          if (picked !== null) {
            onSortChange(picked);
          }
        }}
      >
        {WORKSPACE_SORTS.map((option) => (
          <DropdownMenuRadioItem key={option} value={option}>
            {SORT_LABELS[option]}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);

const WITHIN_LABELS = {
  day: "Last 24 hours",
  month: "Last 30 days",
  week: "Last 7 days",
  year: "Last year",
} satisfies Record<SavedWithin, string>;

const ANY_TIME = "any";

const withinNamed = (value: string) => SAVED_WITHIN.find((within) => within === value);

const without = (filter: ListingFilter, key: keyof ListingFilter) => {
  const { [key]: _dropped, ...kept } = filter;

  return kept satisfies ListingFilter;
};

const FilterMenu = ({ filter }: { filter: ListingFilter }) => {
  const commands = useWorkspaceCommands();
  const on = isFiltered(filter);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant={on ? "secondary" : "ghost"} aria-label="Filter the workspace" />}
      >
        <FilterIcon />
        Filter
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Saved</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={filter.savedWithin ?? ANY_TIME}
            onValueChange={(value) => {
              const within = withinNamed(value);

              commands.showFilter(
                within === undefined
                  ? without(filter, "savedWithin")
                  : { ...filter, savedWithin: within },
              );
            }}
          >
            <DropdownMenuRadioItem value={ANY_TIME}>Any time</DropdownMenuRadioItem>
            {SAVED_WITHIN.map((within) => (
              <DropdownMenuRadioItem key={within} value={within}>
                {WITHIN_LABELS[within]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            commands.askSite(filter);
          }}
        >
          {filter.site === undefined ? "From a site…" : `From ${filter.site}…`}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const FilterChip = ({
  label,
  onClear,
  words = false,
}: {
  label: string;
  onClear: () => void;
  words?: boolean;
}) => (
  <span
    className={cn(
      "flex min-w-0 items-center gap-0.5 rounded-md bg-muted py-0.5 pr-0.5 pl-2 text-body",
      !words && "shrink-0",
    )}
  >
    <span className="truncate">{label}</span>
    <Button
      variant="ghost"
      size="icon"
      className="size-5 shrink-0"
      aria-label={words ? "Clear the words" : `Clear ${label}`}
      onClick={onClear}
    >
      <XIcon />
    </Button>
  </span>
);

const FilterChips = ({ filter }: { filter: ListingFilter }) => {
  const commands = useWorkspaceCommands();

  const clear = (key: keyof ListingFilter) => () => {
    commands.showFilter(without(filter, key));
  };

  return (
    <>
      {filter.savedWithin === undefined ? null : (
        <FilterChip label={WITHIN_LABELS[filter.savedWithin]} onClear={clear("savedWithin")} />
      )}
      {filter.site === undefined ? null : (
        <FilterChip label={filter.site} onClear={clear("site")} />
      )}
    </>
  );
};

const Skeleton = () => (
  <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4 p-4" aria-busy>
    {SKELETON_CARDS.map((key) => (
      <MediaCardSkeleton key={key} />
    ))}
  </div>
);

type WorkspaceBodyProps = Pick<
  WorkspaceViewProps,
  "scope" | "listing" | "kind" | "words" | "filter" | "selection"
>;

const FILTERED_EMPTY = { body: "Nothing here fits those filters.", title: "No matches" };

const NO_MATCH = { body: "Nothing here holds those words.", title: "No matches" };

const WorkspaceBody = ({ scope, listing, kind, words, filter, selection }: WorkspaceBodyProps) => {
  const commands = useWorkspaceCommands();
  const { standing, more } = listing;

  if (standing.kind !== "answered") {
    return (
      <Unanswered
        standing={standing}
        failed="Your workspace couldn't be read."
        loading={<Skeleton />}
      />
    );
  }

  const { data: page, from } = standing;
  let empty = words === null ? EMPTY_WORDS[scope.kind] : NO_MATCH;

  if (words === null && isFiltered(filter)) {
    empty = FILTERED_EMPTY;
  }

  return (
    <>
      {from === "other-scope" ? null : (
        <KindChips
          counts={page.kindCounts}
          kind={kind}
          onKindChange={(next) => {
            commands.showKind(next);
          }}
        />
      )}
      {page.total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 p-8 text-center">
          <p className="m-0 text-subtitle font-semibold">{empty.title}</p>
          <p className="m-0 text-body text-muted-foreground">{empty.body}</p>
        </div>
      ) : (
        <WorkspaceGrid
          listing={page}
          shown={from === "own" && words === null ? { filter, kind, scope } : null}
          selection={selection}
          onNearEnd={more}
        />
      )}
    </>
  );
};

const WordsChip = ({ words }: { words: string }) => {
  const commands = useWorkspaceCommands();

  return (
    <FilterChip
      words
      label={`“${words}”`}
      onClear={() => {
        commands.showWords(null);
      }}
    />
  );
};

export const WorkspaceView = ({
  scope,
  title,
  listing,
  kind,
  words,
  filter,
  sort,
  onSortChange,
  selection,
}: WorkspaceViewProps) => {
  const commands = useWorkspaceCommands();
  const counts = useQuery(useWorkspaceQueries().scopes()).data;

  const total =
    listing.standing.kind === "answered" && listing.standing.from !== "other-scope"
      ? listing.standing.data.total
      : null;

  return (
    <div className="flex h-full min-h-0 flex-col" data-workspace-scope={scope.kind}>
      <TopBar className="px-4">
        <h1 className="m-0 truncate text-title font-semibold">{title}</h1>
        {total === null ? null : (
          <span className="text-body text-muted-foreground tabular-nums">{formatCount(total)}</span>
        )}
        {words === null ? null : <WordsChip words={words} />}
        <FilterChips filter={filter} />
        <div className="ml-auto flex items-center gap-1.5">
          {scope.kind !== "deleted" && (words !== null || kind !== null || isFiltered(filter)) ? (
            <Button
              variant="ghost"
              onClick={() => {
                commands.saveView();
              }}
            >
              Save view…
            </Button>
          ) : null}
          {scope.kind === "parent" ? (
            <Button
              variant="ghost"
              onClick={() => {
                commands.openFile(scope.parentId);
              }}
            >
              Folder note
            </Button>
          ) : null}
          {scope.kind === "deleted" ? null : <FilterMenu filter={filter} />}
          <SortMenu sort={sort} onSortChange={onSortChange} />
          {scope.kind === "deleted" ? (
            <Button
              variant="destructive"
              disabled={counts === undefined || counts.deleted === 0}
              onClick={() => {
                commands.emptyDeleted();
              }}
            >
              Empty Deleted…
            </Button>
          ) : (
            <AddMenu scope={scope} />
          )}
        </div>
      </TopBar>
      {scope.kind === "parent" ? <ViewTabs folderId={scope.parentId} current={null} /> : null}
      <WorkspaceBody
        scope={scope}
        listing={listing}
        kind={kind}
        words={words}
        filter={filter}
        selection={selection}
      />
    </div>
  );
};
