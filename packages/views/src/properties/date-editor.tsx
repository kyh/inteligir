import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";
import { cn } from "@repo/ui/lib/cn";
import { isImeComposing } from "@repo/ui/lib/ime";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";

import { dateValue, repickedDate } from "../view-dates.ts";
import { dateText, hasTime } from "./date-text.ts";

interface Picked {
  // The day picked here, or null while the file's own still stands.
  readonly start: string | null;
  readonly end: string | null;
}

const NOTHING_PICKED: Picked = { end: null, start: null };

const INPUT_CLASS = "h-8 dark:scheme-dark pointer-coarse:h-11";

/** The days picked over a date, and the date they make of it: null once it has no start. */
const usePickedDays = (value: JsonValue | undefined) => {
  const [picked, setPicked] = useState(NOTHING_PICKED);
  const held = dateValue.safeParse(value).data ?? null;
  const heldStart = held?.start.slice(0, 10) ?? "";
  const heldEnd = held?.end?.slice(0, 10) ?? "";
  const start = picked.start ?? heldStart;
  const end = picked.end ?? heldEnd;

  return {
    changed: start !== heldStart || end !== heldEnd,
    end,
    forget: () => {
      setPicked(NOTHING_PICKED);
    },
    held,
    next: start === "" ? null : repickedDate(held, start, end),
    pick: (days: Partial<Picked>) => {
      setPicked({ ...picked, ...days });
    },
    start,
  };
};

/** A date edited: the day it starts and, for one that lasts, the day it ends. Saved on closing. */
export const DateEditor = ({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: JsonValue | undefined;
  onCommit: (next: JsonValue | null) => void;
}) => {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  const { changed, end, forget, held, next, pick, start } = usePickedDays(value);
  const endsEarly = next !== null && end !== "" && next.end === null;
  const shown = dateText(value) ?? "Empty";
  const keepsTime = next !== null && (hasTime(next.start) || hasTime(next.end ?? ""));

  const close = () => {
    setOpen(false);
    forget();
  };

  const save = () => {
    close();

    if (changed) {
      onCommit(next);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !isImeComposing(event)) {
      event.preventDefault();
      save();
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(opens, { reason }) => {
        if (opens) {
          setOpen(true);
        } else if (reason === "escape-key") {
          close();
        } else {
          save();
        }
      }}
    >
      <PopoverTrigger
        aria-label={`${label}: ${shown}`}
        className="flex min-h-7 w-full min-w-0 items-center rounded-md px-1.5 text-left text-body hover:bg-hover"
      >
        <span className={cn("truncate", held === null && "text-muted-foreground")}>{shown}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-2 rounded-2xl p-3">
        <label className="grid grid-cols-[2.5rem_1fr] items-center gap-2 text-body">
          Start
          <Input
            autoFocus
            type="date"
            value={start}
            onChange={(event) => {
              pick({ start: event.target.value });
            }}
            onKeyDown={handleKeyDown}
            className={INPUT_CLASS}
          />
        </label>
        <label className="grid grid-cols-[2.5rem_1fr] items-center gap-2 text-body">
          End
          <Input
            type="date"
            value={end}
            min={start}
            disabled={start === ""}
            aria-invalid={endsEarly}
            aria-describedby={endsEarly ? hintId : undefined}
            onChange={(event) => {
              pick({ end: event.target.value });
            }}
            onKeyDown={handleKeyDown}
            className={INPUT_CLASS}
          />
        </label>
        {endsEarly ? (
          <p id={hintId} className="m-0 ml-12 text-caption text-destructive">
            The end is before the start. Only the start will be saved.
          </p>
        ) : null}
        {keepsTime ? (
          <p className="m-0 ml-12 text-caption text-muted-foreground">Times stay the same.</p>
        ) : null}
        {start === "" ? null : (
          <div className="ml-10 flex gap-1">
            {end === "" ? null : (
              <Button
                variant="ghost"
                size="compact"
                onClick={() => {
                  pick({ end: "" });
                }}
              >
                Remove end
              </Button>
            )}
            <Button
              variant="ghost"
              size="compact"
              onClick={() => {
                close();

                if (held !== null) {
                  onCommit(null);
                }
              }}
            >
              Clear date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};
