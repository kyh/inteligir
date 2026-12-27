import { boardField } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";

import { RelatedTitlesProvider } from "./properties/relation.tsx";
import { ViewBoard } from "./view-board.tsx";
import { ViewCalendar } from "./view-calendar.tsx";
import { ViewCards } from "./view-cards.tsx";
import { ViewChart } from "./view-chart.tsx";
import { dateField } from "./view-dates.ts";
import type { ViewRows } from "./view-rows.ts";
import { ViewTable } from "./view-table.tsx";
import { ViewTimeline } from "./view-timeline.tsx";

const Empty = ({ title, body }: { title: string; body: string }) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-1 p-8 text-center">
    <p className="m-0 text-subtitle font-semibold">{title}</p>
    <p className="m-0 text-body text-muted-foreground">{body}</p>
  </div>
);

/** A view's files drawn in its layout, or a line saying what it still needs. */
export const ViewBody = ({ view, rows }: { view: View; rows: ViewRows }) => (
  <RelatedTitlesProvider titles={rows.titles}>
    <ViewLayout view={view} rows={rows} />
  </RelatedTitlesProvider>
);

const ViewLayout = ({ view, rows }: { view: View; rows: ViewRows }) => {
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

/** The note a view shows above its files when it looks over only the first of them. */
export const ViewTruncated = ({ rows }: { rows: ViewRows }) =>
  rows.truncated ? (
    <output className="block px-4 py-1 text-body text-muted-foreground">
      This view looks over the first 10,000 files only.
    </output>
  ) : null;
