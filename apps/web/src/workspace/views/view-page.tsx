import type { View } from "@repo/contract/workspace/views";
import { Button } from "@repo/ui/components/button";
import { formatCount } from "@repo/ui/lib/plural";
import { Plus as PlusIcon } from "@untitledui/icons";

import { Unanswered } from "../cloud/needs-connection.tsx";
import { cellStanding } from "../cloud/cell-standing.ts";
import { TopBar } from "../top-bar.tsx";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { ViewBoard } from "./view-board.tsx";
import { ViewCalendar } from "./view-calendar.tsx";
import { ViewCards } from "./view-cards.tsx";
import { ViewChart } from "./view-chart.tsx";
import { dateField } from "./view-dates.ts";
import { ViewTimeline } from "./view-timeline.tsx";
import { boardField } from "./view-fields.ts";
import { useViewRows } from "./view-rows.ts";
import type { ViewRows } from "./view-rows.ts";
import { ViewTable } from "./view-table.tsx";
import { ViewTabs } from "./view-tabs.tsx";
import { ViewToolbar } from "./view-toolbar.tsx";

const Empty = ({ title, body }: { title: string; body: string }) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-1 p-8 text-center">
    <p className="m-0 text-subtitle font-semibold">{title}</p>
    <p className="m-0 text-body text-muted-foreground">{body}</p>
  </div>
);

const ViewBody = ({ view, rows }: { view: View; rows: ViewRows }) => {
  const grouped = view.groupBy !== null;

  if (rows.files.length === 0) {
    return view.source.kind === "all" ? (
      <Empty title="Nothing here yet" body="Files that fit this view show up here." />
    ) : (
      <Empty title="This folder is empty" body="Add a file, or press New." />
    );
  }

  switch (view.layout) {
    case "board": {
      const by = boardField(view, rows.defs);

      return by === null ? (
        <Empty
          title="Nothing to sort into columns"
          body="Add a select or status property, or group the view by one."
        />
      ) : (
        <ViewBoard view={view} rows={rows} by={by} />
      );
    }

    case "list":
    case "gallery": {
      return <ViewCards rows={rows} grouped={grouped} gallery={view.layout === "gallery"} />;
    }

    case "calendar":
    case "timeline": {
      const def = dateField(view, rows.defs);

      if (def === null) {
        return (
          <Empty
            title="Nothing to place on days"
            body="Add a date property, then pick it under Date in the view's controls."
          />
        );
      }

      return view.layout === "calendar" ? (
        <ViewCalendar view={view} rows={rows} def={def} />
      ) : (
        <ViewTimeline rows={rows} def={def} />
      );
    }

    case "chart": {
      return <ViewChart view={view} rows={rows} />;
    }

    case "table": {
      return <ViewTable rows={rows} grouped={grouped} />;
    }

    default: {
      throw new Error(`unexpected ${String(view.layout satisfies never)}`);
    }
  }
};

/** A view drawn over its files: a folder's tab, or a smart folder over every file. */
export const ViewPage = ({ view, title }: { view: View; title: string }) => {
  const commands = useWorkspaceCommands();
  const rows = useViewRows(view);
  const standing = cellStanding(rows.read);
  const shown = rows.groups.reduce((total, group) => total + group.rows.length, 0);
  const folderId = view.source.kind === "folder" ? view.source.folderId : null;

  const toolbar = <ViewToolbar view={view} defs={rows.defs} shown={rows.fields} />;

  return (
    <div className="flex h-full min-h-0 flex-col" data-view={view.id}>
      <TopBar className="px-4">
        <h1 className="m-0 truncate text-title font-semibold">{title}</h1>
        {rows.read.data === undefined ? null : (
          <span className="text-body text-muted-foreground tabular-nums">{formatCount(shown)}</span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="secondary"
            onClick={() => {
              if (folderId === null) {
                commands.newNote();
              } else {
                commands.newNoteIn(folderId);
              }
            }}
          >
            <PlusIcon />
            New
          </Button>
        </div>
      </TopBar>
      {folderId === null ? (
        <div className="flex shrink-0 items-center border-b border-border px-4 py-1">{toolbar}</div>
      ) : (
        <ViewTabs folderId={folderId} current={view.id}>
          {toolbar}
        </ViewTabs>
      )}
      {rows.truncated ? (
        <output className="block px-4 py-1 text-body text-muted-foreground">
          This view looks over the first 10,000 files only.
        </output>
      ) : null}
      {standing.kind === "answered" ? (
        <ViewBody view={view} rows={rows} />
      ) : (
        <Unanswered standing={standing} failed="This view couldn't be read." />
      )}
    </div>
  );
};
