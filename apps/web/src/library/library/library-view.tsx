import { saveFolderOf } from "@repo/client/library-labels";
import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { ItemKind } from "@repo/contract/items/item-kind";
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
import type { LibraryScope } from "@repo/contract/library-scope";
import { isFiltered, SAVED_WITHIN } from "@repo/contract/library/listing-filter";
import type { ListingFilter, SavedWithin } from "@repo/contract/library/listing-filter";
import { useQuery } from "@tanstack/react-query";
import {
  SwitchVertical01 as ArrowDownUpIcon,
  Check as CheckIcon,
  FilterFunnel01 as FilterIcon,
  Plus as PlusIcon,
  XClose as XIcon,
} from "@untitledui/icons";
import { useRef } from "react";

import { TIDY_LABEL } from "../agent/tidy-library.ts";
import { useLibraryQueries } from "../cloud/library-context.tsx";
import { LIBRARY_SORTS } from "../prefs.ts";
import type { LibrarySort } from "../prefs.ts";
import { TopBar } from "../top-bar.tsx";
import { filesPayload } from "./capture/capture-payload.ts";
import { KindChips } from "./kind-chips.tsx";
import { useLibraryCommands } from "./library-commands-context.tsx";
import { LibraryGrid } from "./library-grid.tsx";
import type { LibrarySelectionStore } from "./library-selection.ts";
import type { ListingView } from "@repo/client/listing-view";
import type { CellStanding } from "../cloud/cell-standing.ts";

export type ListingPlaceholder = "same-scope" | "other-scope" | null;

interface LibraryListing {
  readonly standing: CellStanding<ListingView>;
  readonly placeholder: ListingPlaceholder;
  readonly more: () => void;
}

const SKELETON_CARDS = ["a", "b", "c", "d", "e", "f"] as const;

const SORT_LABELS = {
  modified: "Last changed",
  saved: "Date saved",
  title: "Title",
} satisfies Record<LibrarySort, string>;

const sortNamed = (value: string) => LIBRARY_SORTS.find((sort) => sort === value) ?? null;

export interface LibraryViewProps {
  readonly scope: LibraryScope;
  readonly title: string;
  readonly listing: LibraryListing;
  readonly kind: ItemKind | null;
  readonly words: string | null;
  readonly filter: ListingFilter;
  readonly sort: LibrarySort;
  readonly onSortChange: (sort: LibrarySort) => void;
  readonly selection: LibrarySelectionStore;
}

interface EmptyWords {
  readonly title: string;
  readonly body: string;
}

const emptyWords = (scope: LibraryScope) => {
  switch (scope.kind) {
    case "deleted": {
      return {
        body: "What you delete waits here until you empty it.",
        title: "Nothing deleted",
      } satisfies EmptyWords;
    }

    case "inbox": {
      return {
        body: "New saves wait here until you mark them done or snooze them.",
        title: "Inbox zero",
      } satisfies EmptyWords;
    }

    case "unsorted": {
      return {
        body: "Everything here is in a folder.",
        title: "Nothing unsorted",
      } satisfies EmptyWords;
    }

    case "tag": {
      return {
        body: "No item carries this tag now.",
        title: "Nothing tagged",
      } satisfies EmptyWords;
    }

    case "parent": {
      return {
        body: "Save a link here, add a file, or write a note.",
        title: "This folder is empty",
      } satisfies EmptyWords;
    }

    case "all": {
      return {
        body: "Save a link, add a file or write a note, and it appears here.",
        title: "Your library is empty",
      } satisfies EmptyWords;
    }

    default: {
      throw new Error(`unexpected ${String(scope satisfies never)}`);
    }
  }
};

const AddMenu = ({ scope }: { scope: LibraryScope }) => {
  const commands = useLibraryCommands();
  const picker = useRef<HTMLInputElement | null>(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="secondary" aria-label="Add to the library" />}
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
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger render={<Button variant="ghost" aria-label="Sort the library" />}>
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
        {LIBRARY_SORTS.map((option) => (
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
  const commands = useLibraryCommands();
  const on = isFiltered(filter);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant={on ? "secondary" : "ghost"} aria-label="Filter the library" />}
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
            commands.showFilter(
              filter.highlighted === true
                ? without(filter, "highlighted")
                : { ...filter, highlighted: true },
            );
          }}
        >
          With highlights
          {filter.highlighted === true ? <CheckIcon className="ml-auto" /> : null}
        </DropdownMenuItem>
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

const FilterChip = ({ label, onClear }: { label: string; onClear: () => void }) => (
  <span className="flex min-w-0 shrink-0 items-center gap-0.5 rounded-md bg-muted py-0.5 pr-0.5 pl-2 text-body">
    <span className="truncate">{label}</span>
    <Button
      variant="ghost"
      size="icon"
      className="size-5 shrink-0"
      aria-label={`Clear ${label}`}
      onClick={onClear}
    >
      <XIcon />
    </Button>
  </span>
);

const FilterChips = ({ filter }: { filter: ListingFilter }) => {
  const commands = useLibraryCommands();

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
      {filter.highlighted === true ? (
        <FilterChip label="With highlights" onClear={clear("highlighted")} />
      ) : null}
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

type LibraryBodyProps = Pick<
  LibraryViewProps,
  "scope" | "listing" | "kind" | "words" | "filter" | "selection"
>;

const FILTERED_EMPTY = { body: "Nothing here fits those filters.", title: "No matches" };

const NO_MATCH = { body: "Nothing here holds those words.", title: "No matches" };

const LibraryBody = ({ scope, listing, kind, words, filter, selection }: LibraryBodyProps) => {
  const commands = useLibraryCommands();
  const { standing, more, placeholder } = listing;

  switch (standing.kind) {
    case "needs-connection": {
      return (
        <p className="m-0 p-4 text-body text-muted-foreground" data-needs-connection>
          {NEEDS_CONNECTION}
        </p>
      );
    }

    case "missing":
    case "unreachable": {
      return (
        <p className="m-0 p-4 text-body text-muted-foreground">
          {refusalText(standing.error, "Your library couldn't be read.")}
        </p>
      );
    }

    case "loading": {
      return <Skeleton />;
    }

    case "answered": {
      break;
    }

    default: {
      throw new Error(`unexpected ${String(standing satisfies never)}`);
    }
  }

  const page = standing.data;

  if (placeholder !== null && page.total === 0) {
    return <Skeleton />;
  }

  let empty = words === null ? emptyWords(scope) : NO_MATCH;

  if (words === null && isFiltered(filter)) {
    empty = FILTERED_EMPTY;
  }

  return (
    <>
      {placeholder === "other-scope" ? null : (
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
        <LibraryGrid
          listing={page}
          shown={placeholder === null && words === null ? { filter, kind, scope } : null}
          selection={selection}
          onNearEnd={more}
        />
      )}
    </>
  );
};

const WordsChip = ({ words }: { words: string }) => {
  const commands = useLibraryCommands();

  return (
    <span className="flex min-w-0 items-center gap-0.5 rounded-md bg-muted py-0.5 pr-0.5 pl-2 text-body">
      <span className="truncate">“{words}”</span>
      <Button
        variant="ghost"
        size="icon"
        className="size-5 shrink-0"
        aria-label="Clear the words"
        onClick={() => {
          commands.showWords(null);
        }}
      >
        <XIcon />
      </Button>
    </span>
  );
};

export const LibraryView = ({
  scope,
  title,
  listing,
  kind,
  words,
  filter,
  sort,
  onSortChange,
  selection,
}: LibraryViewProps) => {
  const commands = useLibraryCommands();
  const counts = useQuery(useLibraryQueries().scopes()).data;
  const tidyOffered = counts !== undefined && counts.unsorted + counts.untagged > 0;

  const total =
    listing.standing.kind === "answered" && listing.placeholder !== "other-scope"
      ? listing.standing.data.total
      : null;

  return (
    <div className="flex h-full min-h-0 flex-col" data-library-scope={scope.kind}>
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
          {tidyOffered && scope.kind !== "deleted" ? (
            <Button
              variant="ghost"
              onClick={() => {
                commands.startTidy();
              }}
            >
              {TIDY_LABEL}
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
      <LibraryBody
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
