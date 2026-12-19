import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { cn } from "@repo/ui/lib/cn";
import { Check as CheckIcon } from "@untitledui/icons";
import { z } from "zod";

import { RelationValue } from "./relation.tsx";

type OptionColor = Extract<PropertyDef, { options: unknown }>["options"][number]["color"];

// Option chips take the same nine colours everywhere a property shows.
const OPTION_CLASSES = {
  blue: "bg-blue-500/15 text-blue-800 dark:text-blue-200",
  brown: "bg-amber-900/15 text-amber-950 dark:text-amber-200",
  gray: "bg-muted text-foreground",
  green: "bg-green-500/15 text-green-800 dark:text-green-200",
  orange: "bg-orange-500/15 text-orange-800 dark:text-orange-200",
  pink: "bg-pink-500/15 text-pink-800 dark:text-pink-200",
  purple: "bg-purple-500/15 text-purple-800 dark:text-purple-200",
  red: "bg-red-500/15 text-red-800 dark:text-red-200",
  yellow: "bg-yellow-500/20 text-yellow-900 dark:text-yellow-200",
} satisfies Record<OptionColor, string>;

const CLASS_BY_COLOR: ReadonlyMap<string, string> = new Map(Object.entries(OPTION_CLASSES));

const optionClass = (color: string | null) =>
  CLASS_BY_COLOR.get(color ?? "gray") ?? OPTION_CLASSES.gray;

// The same colours as solid marks, for a chart's segments and their legend swatches.
const MARK_CLASSES = {
  blue: "text-blue-500",
  brown: "text-amber-800",
  gray: "text-zinc-400",
  green: "text-green-500",
  orange: "text-orange-500",
  pink: "text-pink-500",
  purple: "text-purple-500",
  red: "text-red-500",
  yellow: "text-yellow-500",
} satisfies Record<OptionColor, string>;

const MARK_BY_COLOR: ReadonlyMap<string, string> = new Map(Object.entries(MARK_CLASSES));

export const optionMarkClass = (color: string | null) =>
  MARK_BY_COLOR.get(color ?? "gray") ?? MARK_CLASSES.gray;

export const OptionChip = ({ name, color }: { name: string; color: string | null }) => (
  <span
    className={cn(
      "inline-flex h-5 max-w-full items-center truncate rounded-[4px] px-1.5 text-caption",
      optionClass(color),
    )}
  >
    {name}
  </span>
);

const DAY = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const MOMENT = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const dateValue = z.strictObject({ end: z.string().nullable(), start: z.string() });

const dayText = (value: string) => {
  const moment = value.length > 10;
  const date = new Date(moment ? value : `${value}T00:00`);

  return Number.isNaN(date.getTime()) ? value : (moment ? MOMENT : DAY).format(date);
};

const dateText = (value: JsonValue | undefined) => {
  const held = dateValue.safeParse(value);

  if (!held.success) {
    return null;
  }

  const { start, end } = held.data;

  return end === null ? dayText(start) : `${dayText(start)} → ${dayText(end)}`;
};

const CURRENCIES = { dollar: "USD", euro: "EUR", pound: "GBP", yen: "JPY" } as const;

const numberText = (def: Extract<PropertyDef, { type: "number" }>, value: number) => {
  if (def.format === "number") {
    return new Intl.NumberFormat().format(value);
  }

  if (def.format === "percent") {
    return new Intl.NumberFormat(undefined, { style: "percent" }).format(value / 100);
  }

  return new Intl.NumberFormat(undefined, {
    currency: CURRENCIES[def.format],
    style: "currency",
  }).format(value);
};

const colorOf = (def: PropertyDef, name: string) =>
  "options" in def
    ? (def.options.find((option) => option.name.toLowerCase() === name.toLowerCase())?.color ??
      null)
    : null;

const namesIn = (value: JsonValue | undefined) => {
  const one = z.string().safeParse(value);

  return one.success ? [one.data] : (z.array(z.string()).safeParse(value).data ?? []);
};

const plainText = (value: JsonValue | undefined) => {
  const parsed = z.union([z.string(), z.number(), z.boolean()]).safeParse(value);

  return parsed.success ? String(parsed.data) : "";
};

/** A property's value as it reads in a cell or a card: chips for options, dates in words. */
export const PropertyValue = ({
  def,
  value,
}: {
  def: PropertyDef | null;
  value: JsonValue | undefined;
}) => {
  if (value === undefined || value === null) {
    return null;
  }

  switch (def?.type) {
    case "select":
    case "status":
    case "multi_select": {
      return (
        <span className="flex min-w-0 flex-wrap gap-1">
          {namesIn(value).map((name) => (
            <OptionChip key={name} name={name} color={colorOf(def, name)} />
          ))}
        </span>
      );
    }

    case "checkbox": {
      return value === true ? <CheckIcon aria-label="Checked" className="size-4" /> : null;
    }

    case "date": {
      return <span className="truncate">{dateText(value)}</span>;
    }

    case "number": {
      const number = z.number().safeParse(value);

      return number.success ? (
        <span className="truncate tabular-nums">{numberText(def, number.data)}</span>
      ) : null;
    }

    case "url": {
      const href = plainText(value);

      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate underline"
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          {href.replace(/^https?:\/\//u, "")}
        </a>
      );
    }

    case "relation": {
      return <RelationValue value={value} />;
    }

    case "files": {
      const count = namesIn(value).length;

      return (
        <span className="text-muted-foreground">
          {count === 1 ? "1 file" : `${String(count)} files`}
        </span>
      );
    }

    case "text":
    case "email":
    case "phone":
    case undefined: {
      return <span className="truncate">{plainText(value)}</span>;
    }

    default: {
      throw new Error(`unexpected ${String(def satisfies never)}`);
    }
  }
};
