import { Suspense, lazy } from "react";
import { PlateElement, useEditorRef, useElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { formatIsoDate, parseIsoDate } from "@repo/contract/iso-date";

import { stringProp } from "@repo/editor/headless/node-props";

import { cn } from "@repo/ui/lib/cn";

import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";
import { Switch } from "@repo/ui/components/switch";
import { Bell01 as BellIcon } from "@untitledui/icons";

import { useEditPopover } from "./edit-popover.ts";

const Calendar = lazy(
  async () =>
    await import("@repo/editor/nodes/calendar").then((mod) => ({ default: mod.Calendar })),
);

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

const label = (value: string) => {
  const date = parseIsoDate(value);

  if (!date) {
    return value || "Pick a date";
  }

  const today = new Date();
  const dayDiff = Math.round((startOfDay(date) - startOfDay(today)) / 86_400_000);

  if (dayDiff === 0) {
    return "Today";
  }

  if (dayDiff === -1) {
    return "Yesterday";
  }

  if (dayDiff === 1) {
    return "Tomorrow";
  }

  return date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

const DEFAULT_REMIND = "09:00";

// a device that can show reminders asks once, on the first one set; the phone asks on its own
const askToNotify = () => {
  if ("Notification" in globalThis && Notification.permission === "default") {
    void Notification.requestPermission();
  }
};

const RemindRow = ({
  remind,
  onRemind,
}: {
  readonly remind: string | undefined;
  readonly onRemind: (remind: string | undefined) => void;
}) => (
  <div className="flex items-center gap-2 border-t border-border px-3 py-2">
    <Switch
      checked={remind !== undefined}
      label="Remind me"
      onCheckedChange={(on) => {
        if (on) {
          askToNotify();
        }

        onRemind(on ? DEFAULT_REMIND : undefined);
      }}
    />
    {remind === undefined ? null : (
      <input
        type="time"
        aria-label="Reminder time"
        value={remind}
        className="ml-auto rounded-sm bg-transparent px-1 text-body outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        onChange={(event) => {
          if (/^\d\d:\d\d$/u.test(event.target.value)) {
            onRemind(event.target.value);
          }
        }}
      />
    )}
  </div>
);

export const DateElement = (props: PlateElementProps) => {
  const editor = useEditorRef();
  const element = useElement();
  const { open, setOpen } = useEditPopover();

  const value = stringProp(element, "date") ?? "";
  const remind = stringProp(element, "remind");

  const setRemind = (next: string | undefined) => {
    const at = editor.api.findPath(element);

    if (at) {
      editor.tf.setNodes({ remind: next }, { at });
    }
  };

  return (
    <PlateElement {...props} as="span" className="inline-block">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className={cn(
            "w-fit cursor-pointer rounded-sm px-0.5 text-primary/65 transition-colors hover:bg-primary/10",
            open && "bg-primary/10",
          )}
          contentEditable={false}
          draggable={false}
        >
          <span className="font-semibold text-primary/45">@</span>
          {label(value)}
          {remind === undefined ? null : (
            <>
              {" "}
              <BellIcon aria-label="Reminder" className="inline size-3.5 align-[-2px]" />
              {remind}
            </>
          )}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Suspense fallback={<div className="size-64 animate-pulse rounded-lg bg-muted" />}>
            <Calendar
              autoFocus
              mode="single"
              selected={parseIsoDate(value) ?? undefined}
              onSelect={(date) => {
                const at = editor.api.findPath(element);

                if (date && at) {
                  editor.tf.setNodes({ date: formatIsoDate(date) }, { at });
                }

                setOpen(false);
              }}
            />
          </Suspense>
          <RemindRow remind={remind} onRemind={setRemind} />
        </PopoverContent>
      </Popover>
      {props.children}
    </PlateElement>
  );
};
