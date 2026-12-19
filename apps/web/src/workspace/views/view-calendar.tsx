import type { ListedFile } from "@repo/client/workspace-queries";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { dayOf } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import { Button } from "@repo/ui/components/button";
import { cn } from "@repo/ui/lib/cn";
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Plus as PlusIcon,
} from "@untitledui/icons";
import { useState } from "react";
import { z } from "zod";

import { propertyOp } from "../properties/property-op.ts";
import { useNow } from "../relative-time.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { addDays, dateOfDay, daysBetween, movedDate, spanOf } from "./view-dates.ts";
import type { Span } from "./view-dates.ts";
import { fileTitle } from "./view-cells.tsx";
import type { ViewRows } from "./view-rows.ts";

const DRAGGED = "application/x-inteligir-dated";

const MONTH = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });

const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: "short" });

// A date spread over more days than this shows on its first ones only.
const SPAN_DAYS_MAX = 62;

const WEEKS = 6;

const firstOfMonth = (day: string) => `${day.slice(0, 8)}01`;

const monthsOn = (month: string, months: number) => {
  const at = dateOfDay(month);

  return dayOf(new Date(at.getFullYear(), at.getMonth() + months, 1).getTime());
};

interface Dated {
  readonly file: ListedFile;
  readonly span: Span;
}

const byDay = (dated: readonly Dated[]) => {
  const days = new Map<string, Dated[]>();

  for (const each of dated) {
    const length = Math.min(daysBetween(each.span.start, each.span.end), SPAN_DAYS_MAX);

    for (let step = 0; step <= length; step += 1) {
      const day = addDays(each.span.start, step);
      days.set(day, [...(days.get(day) ?? []), each]);
    }
  }

  return days;
};

const dropped = z.object({ day: z.string(), id: z.string() });

const droppedIn = (data: DataTransfer) => {
  try {
    return dropped.safeParse(JSON.parse(data.getData(DRAGGED))).data ?? null;
  } catch {
    return null;
  }
};

/** Files on a month's days by a date property; dragging one to another day moves its date. */
export const ViewCalendar = ({
  view,
  rows,
  def,
}: {
  view: View;
  rows: ViewRows;
  def: PropertyDef;
}) => {
  const commands = useWorkspaceCommands();
  const today = dayOf(useNow());
  const [month, setMonth] = useState(() => firstOfMonth(today));
  const [over, setOver] = useState<string | null>(null);
  const folderId = view.source.kind === "folder" ? view.source.folderId : null;

  const dated = rows.groups.flatMap((group) =>
    group.rows.flatMap((row) => {
      const file = rows.byId.get(row.id);
      const span = file === undefined ? null : spanOf(file.fields.properties, def.name);

      return file === undefined || span === null ? [] : [{ file, span }];
    }),
  );

  const days = byDay(dated);
  const start = addDays(month, -dateOfDay(month).getDay());
  const grid = Array.from({ length: WEEKS * 7 }, (_, index) => addDays(start, index));

  const move = (id: string, from: string, to: string) => {
    const each = dated.find(({ file }) => file.id === id);

    if (each === undefined || from === to) {
      return;
    }

    commands.setProperty(
      id,
      propertyOp(
        each.file.fields.properties,
        def.name,
        movedDate(each.span, daysBetween(from, to)),
      ),
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-4">
      <div className="flex items-center gap-1">
        <h2 className="m-0 mr-auto text-subtitle font-semibold">
          {MONTH.format(dateOfDay(month))}
        </h2>
        <Button
          variant="ghost"
          onClick={() => {
            setMonth(firstOfMonth(today));
          }}
        >
          Today
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          onClick={() => {
            setMonth(monthsOn(month, -1));
          }}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next month"
          onClick={() => {
            setMonth(monthsOn(month, 1));
          }}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <div className="grid grid-cols-7 text-caption text-muted-foreground">
        {grid.slice(0, 7).map((day) => (
          <span key={day} className="px-2 py-1">
            {WEEKDAY.format(dateOfDay(day))}
          </span>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7 overflow-auto rounded-xl border border-border">
        {grid.map((day) => {
          const inMonth = day.slice(0, 7) === month.slice(0, 7);
          const shown = days.get(day) ?? [];

          return (
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- a drop target; a file's date also edits from its own editor
            <div
              key={day}
              aria-label={dateOfDay(day).toDateString()}
              className={cn(
                "group/day flex min-h-24 min-w-0 flex-col gap-1 border-r border-b border-border/60 p-1",
                !inMonth && "bg-muted/30",
                over === day && "bg-fluid-accent/10",
              )}
              onDragOver={(event) => {
                if (event.dataTransfer.types.includes(DRAGGED)) {
                  event.preventDefault();
                  setOver(day);
                }
              }}
              onDragLeave={() => {
                setOver(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setOver(null);
                const moved = droppedIn(event.dataTransfer);

                if (moved !== null) {
                  move(moved.id, moved.day, day);
                }
              }}
            >
              <div className="flex items-center">
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-caption tabular-nums",
                    day === today && "bg-fluid-accent text-white",
                    day !== today && !inMonth && "text-muted-foreground",
                  )}
                >
                  {dateOfDay(day).getDate()}
                </span>
                {folderId === null ? null : (
                  <button
                    type="button"
                    aria-label={`New on ${dateOfDay(day).toDateString()}`}
                    className="ml-auto rounded-md p-0.5 text-muted-foreground opacity-0 group-hover/day:opacity-100 hover:bg-hover focus-visible:opacity-100"
                    onClick={() => {
                      commands.newNoteIn(
                        folderId,
                        propertyOp({}, def.name, { end: null, start: day }),
                      );
                    }}
                  >
                    <PlusIcon className="size-3.5" />
                  </button>
                )}
              </div>
              {shown.map(({ file }) => (
                <button
                  key={file.id}
                  type="button"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(DRAGGED, JSON.stringify({ day, id: file.id }));
                    event.dataTransfer.effectAllowed = "move";
                  }}
                  onClick={() => {
                    commands.openFile(file.id);
                  }}
                  className="truncate rounded-md bg-card px-1.5 py-0.5 text-left text-caption shadow-xs ring-1 ring-border hover:bg-hover"
                >
                  {fileTitle(file)}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};
