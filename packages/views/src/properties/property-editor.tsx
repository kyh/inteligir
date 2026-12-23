import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Input } from "@repo/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";
import { Textarea } from "@repo/ui/components/textarea";
import { cn } from "@repo/ui/lib/cn";
import { isImeComposing } from "@repo/ui/lib/ime";
import { Check as CheckIcon } from "@untitledui/icons";
import { useState } from "react";
import type { KeyboardEvent } from "react";
import { z } from "zod";

import { repickedDate } from "../view-dates.ts";
import { OptionChip, PropertyValue } from "./property-value.tsx";
import { RelationEditor } from "./relation.tsx";

/** What an editor hands back: the new value, or null to take the property off the file. */
type Commit = (next: JsonValue | null) => void;

const FIELD_CLASS =
  "h-7 border-transparent bg-transparent px-1.5 text-body shadow-none hover:bg-hover focus-visible:bg-card focus-visible:ring-1";

const LINE_TYPES = {
  email: "email",
  number: "number",
  phone: "tel",
  text: "text",
  url: "url",
} as const;

type LineType = keyof typeof LINE_TYPES;

const shownOf = (value: JsonValue | undefined) => {
  const parsed = z.union([z.string(), z.number()]).safeParse(value);

  return parsed.success ? String(parsed.data) : "";
};

const readLine = (type: LineType, typed: string) => {
  const trimmed = typed.trim();

  if (trimmed === "") {
    return null;
  }

  if (type !== "number") {
    return type === "text" ? typed : trimmed;
  }

  const number = Number(trimmed);

  return Number.isFinite(number) ? number : undefined;
};

const settles = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>, stored: string) => {
  if (isImeComposing(event)) {
    return;
  }

  if (event.key === "Enter" && event.currentTarget instanceof HTMLInputElement) {
    event.preventDefault();
    event.currentTarget.blur();
  } else if (event.key === "Escape") {
    event.currentTarget.value = stored;
    event.currentTarget.blur();
  }
};

const LineEditor = ({
  type,
  label,
  value,
  onCommit,
}: {
  type: LineType;
  label: string;
  value: JsonValue | undefined;
  onCommit: Commit;
}) => {
  const stored = shownOf(value);

  if (type === "text" && /[\n\r]/u.test(stored)) {
    return (
      <Textarea
        key={stored}
        defaultValue={stored}
        onBlur={(event) => {
          if (event.target.value !== stored) {
            onCommit(event.target.value === "" ? null : event.target.value);
          }
        }}
        onKeyDown={(event) => {
          settles(event, stored);
        }}
        spellCheck={false}
        className={cn("min-h-7 py-1", FIELD_CLASS)}
        aria-label={label}
      />
    );
  }

  return (
    <Input
      key={stored}
      type={LINE_TYPES[type]}
      step={type === "number" ? "any" : undefined}
      defaultValue={stored}
      onBlur={(event) => {
        const next = readLine(type, event.target.value);

        if (next === undefined) {
          event.target.value = stored;
        } else if (String(next ?? "") !== stored) {
          onCommit(next);
        }
      }}
      onKeyDown={(event) => {
        settles(event, stored);
      }}
      spellCheck={false}
      placeholder="Empty"
      className={FIELD_CLASS}
      aria-label={label}
    />
  );
};

const dateValue = z.strictObject({ end: z.string().nullable(), start: z.string() });

const DateEditor = ({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: JsonValue | undefined;
  onCommit: Commit;
}) => {
  const held = dateValue.safeParse(value).data ?? null;
  const start = held?.start.slice(0, 10) ?? "";
  const end = held?.end?.slice(0, 10) ?? "";

  const commit = (nextStart: string, nextEnd: string) => {
    if (nextStart === "") {
      onCommit(null);
    } else if (nextStart !== start || nextEnd !== end) {
      onCommit(repickedDate(held, nextStart, nextEnd));
    }
  };

  return (
    <span className="flex items-center gap-1">
      <Input
        key={`start ${start}`}
        type="date"
        defaultValue={start}
        onBlur={(event) => {
          commit(event.target.value, end);
        }}
        onKeyDown={(event) => {
          settles(event, start);
        }}
        className={FIELD_CLASS}
        aria-label={label}
      />
      {held === null || held.end === null ? null : (
        <Input
          key={`end ${end}`}
          type="date"
          defaultValue={end}
          min={start}
          onBlur={(event) => {
            commit(start, event.target.value);
          }}
          onKeyDown={(event) => {
            settles(event, end);
          }}
          className={cn(FIELD_CLASS, end === "" && "text-muted-foreground")}
          aria-label={`${label} end`}
        />
      )}
    </span>
  );
};

type OptionDef = Extract<PropertyDef, { options: unknown }>;

const namesIn = (value: JsonValue | undefined) => {
  const one = z.string().safeParse(value);

  return one.success ? [one.data] : (z.array(z.string()).safeParse(value).data ?? []);
};

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const OptionsEditor = ({
  def,
  label,
  value,
  onCommit,
}: {
  def: OptionDef;
  label: string;
  value: JsonValue | undefined;
  onCommit: Commit;
}) => {
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const chosen = namesIn(value);
  const many = def.type === "multi_select";

  const shown = def.options.filter(
    ({ name }) => typed === "" || name.toLowerCase().includes(typed.toLowerCase()),
  );

  const fresh = typed.trim() !== "" && !def.options.some(({ name }) => same(name, typed.trim()));

  const pick = (name: string) => {
    setTyped("");

    if (!many) {
      setOpen(false);
      onCommit(chosen.some((held) => same(held, name)) ? null : name);

      return;
    }

    const next = chosen.some((held) => same(held, name))
      ? chosen.filter((held) => !same(held, name))
      : [...chosen, name];

    onCommit(next.length === 0 ? null : next);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={label}
        className="flex min-h-7 w-full items-center rounded-md px-1.5 text-left text-body hover:bg-hover"
      >
        {chosen.length === 0 ? (
          <span className="text-muted-foreground">Empty</span>
        ) : (
          <PropertyValue def={def} value={value} />
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-1 rounded-2xl p-1.5">
        <Input
          autoFocus
          value={typed}
          placeholder={def.options.length === 0 ? "Type an option" : "Find or add an option"}
          aria-label={`${label} option`}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !isImeComposing(event)) {
              event.preventDefault();
              const [first] = shown;

              if (fresh) {
                pick(typed.trim());
              } else if (first !== undefined) {
                pick(first.name);
              }
            }
          }}
          className="h-8"
        />
        <div aria-label={`${label} options`} className="flex max-h-64 flex-col overflow-y-auto">
          {shown.map((option) => {
            const on = chosen.some((held) => same(held, option.name));

            return (
              <button
                key={option.name}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  pick(option.name);
                }}
                className="flex h-8 items-center gap-2 rounded-md px-1.5 text-left hover:bg-hover"
              >
                <OptionChip name={option.name} color={option.color} />
                {on ? <CheckIcon aria-hidden className="ml-auto size-4" /> : null}
              </button>
            );
          })}
          {fresh ? (
            <button
              type="button"
              onClick={() => {
                pick(typed.trim());
              }}
              className="flex h-8 items-center gap-2 rounded-md px-1.5 text-left text-body hover:bg-hover"
            >
              Add <OptionChip name={typed.trim()} color={null} />
            </button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
};

/** A property's editor for its type: a line, a date, a checkbox or an option picker. */
export const PropertyEditor = ({
  def,
  label,
  value,
  onCommit,
}: {
  def: PropertyDef | null;
  label: string;
  value: JsonValue | undefined;
  onCommit: Commit;
}) => {
  switch (def?.type) {
    case "select":
    case "status":
    case "multi_select": {
      return <OptionsEditor def={def} label={label} value={value} onCommit={onCommit} />;
    }

    case "checkbox": {
      return (
        <span className="flex h-7 items-center px-1.5">
          <Checkbox
            checked={value === true}
            onCheckedChange={(checked) => {
              onCommit(checked);
            }}
            aria-label={label}
          />
        </span>
      );
    }

    case "date": {
      return <DateEditor label={label} value={value} onCommit={onCommit} />;
    }

    case "relation": {
      return <RelationEditor def={def} label={label} value={value} onCommit={onCommit} />;
    }

    case "files": {
      return (
        <span className="flex h-7 items-center px-1.5 text-body">
          <PropertyValue def={def} value={value} />
        </span>
      );
    }

    case "number":
    case "url":
    case "email":
    case "phone":
    case "text": {
      return <LineEditor type={def.type} label={label} value={value} onCommit={onCommit} />;
    }

    case undefined: {
      return <LineEditor type="text" label={label} value={value} onCommit={onCommit} />;
    }

    default: {
      throw new Error(`unexpected ${String(def satisfies never)}`);
    }
  }
};
