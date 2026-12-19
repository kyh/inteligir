import type { PropertyDef } from "@repo/contract/workspace/properties";
import { dayOf } from "@repo/contract/workspace/views";
import { Button } from "@repo/ui/components/button";
import { cn } from "@repo/ui/lib/cn";
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "@untitledui/icons";
import { useState } from "react";

import { useNow } from "../relative-time.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { addDays, dateOfDay, daysBetween, spanOf } from "./view-dates.ts";
import { TitleCell, fileTitle } from "./view-cells.tsx";
import type { ViewRows } from "./view-rows.ts";

const WINDOW_DAYS = 28;

const STEP_DAYS = 14;

// A day is at least this wide; wider panes spread the same days out.
const DAY_MIN_PX = 24;

const MONTH = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" });

// The window opens a week before the week holding the day, on that week's first day.
const windowFor = (day: string) => addDays(day, -dateOfDay(day).getDay() - 7);

/** Files as bars across days, from each date's start to its end. */
export const ViewTimeline = ({ rows, def }: { rows: ViewRows; def: PropertyDef }) => {
  const commands = useWorkspaceCommands();
  const today = dayOf(useNow());
  const [first, setFirst] = useState(() => windowFor(today));
  const last = addDays(first, WINDOW_DAYS - 1);
  const days = Array.from({ length: WINDOW_DAYS }, (_, index) => addDays(first, index));

  const placed = rows.groups.flatMap((group) =>
    group.rows.flatMap((row) => {
      const file = rows.byId.get(row.id);
      const span = file === undefined ? null : spanOf(file.fields.properties, def.name);

      return file === undefined || span === null ? [] : [{ file, span }];
    }),
  );

  const shown = placed.filter(({ span }) => span.end >= first && span.start <= last);
  const kept = rows.groups.reduce((total, group) => total + group.rows.length, 0);
  const undated = kept - placed.length;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-4">
      <div className="flex items-center gap-1">
        <h2 className="m-0 mr-auto text-subtitle font-semibold">
          {MONTH.format(dateOfDay(first))} – {MONTH.format(dateOfDay(last))}
        </h2>
        <Button
          variant="ghost"
          onClick={() => {
            setFirst(windowFor(today));
          }}
        >
          Today
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Earlier"
          onClick={() => {
            setFirst(addDays(first, -STEP_DAYS));
          }}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Later"
          onClick={() => {
            setFirst(addDays(first, STEP_DAYS));
          }}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-border">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `12rem minmax(${String(WINDOW_DAYS * DAY_MIN_PX)}px, 1fr)`,
          }}
        >
          <div className="sticky top-0 left-0 z-20 border-b border-border bg-background" />
          <div className="sticky top-0 z-10 flex border-b border-border bg-background">
            {days.map((day) => (
              <span
                key={day}
                className={cn(
                  "flex min-w-0 flex-1 justify-center py-1.5 text-caption tabular-nums",
                  day === today ? "text-foreground" : "text-muted-foreground",
                  day.endsWith("-01") && "border-l border-border font-semibold",
                )}
              >
                {dateOfDay(day).getDate()}
              </span>
            ))}
          </div>
          {shown.map(({ file, span }) => {
            const from = Math.max(0, daysBetween(first, span.start));
            const to = Math.min(WINDOW_DAYS - 1, daysBetween(first, span.end));

            return (
              <div key={file.id} className="contents" data-view-row={file.id}>
                <div className="sticky left-0 z-10 flex h-9 items-center border-b border-border/60 bg-background px-3">
                  <TitleCell file={file} />
                </div>
                <div className="relative h-9 border-b border-border/60">
                  {today >= first && today <= last ? (
                    <div
                      aria-hidden
                      className="absolute inset-y-0 border-l border-fluid-accent/60"
                      style={{
                        left: `${String(((daysBetween(first, today) + 0.5) / WINDOW_DAYS) * 100)}%`,
                      }}
                    />
                  ) : null}
                  <button
                    type="button"
                    title={fileTitle(file)}
                    className="absolute top-1.5 h-6 truncate rounded-md bg-fluid-accent/20 px-2 text-left text-caption text-foreground ring-1 ring-fluid-accent/40 hover:bg-fluid-accent/30"
                    style={{
                      left: `calc(${String((from / WINDOW_DAYS) * 100)}% + 2px)`,
                      width: `calc(${String(((to - from + 1) / WINDOW_DAYS) * 100)}% - 4px)`,
                    }}
                    onClick={() => {
                      commands.openFile(file.id);
                    }}
                  >
                    {fileTitle(file)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {shown.length === 0 ? (
          <p className="m-0 p-4 text-body text-muted-foreground">Nothing falls in these weeks.</p>
        ) : null}
      </div>
      {undated > 0 ? (
        <p className="m-0 text-body text-muted-foreground">
          {undated === 1 ? "1 file has" : `${String(undated)} files have`} no {def.name}.
        </p>
      ) : null}
    </div>
  );
};
