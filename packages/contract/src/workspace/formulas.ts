import jsep from "jsep";
import { z } from "zod";

import type { JsonValue } from "./canonical-json.ts";

/**
 * Formulas (docs/adr/0010): a small expression language over one file's properties, written the
 * familiar way (`prop("Points") * 2`, `if(prop("Done"), "✓", "")`, `prop("Name").upper()`).
 * jsep parses; this file only evaluates, over a fixed table of functions, so a formula can never
 * run code of its own.
 */

jsep.addBinaryOp("and", 2);

jsep.addBinaryOp("or", 1);

jsep.addUnaryOp("not");

export const FORMULA_MAX = 2000;

export type FormulaValue =
  | { readonly kind: "empty" }
  | { readonly kind: "number"; readonly value: number }
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "boolean"; readonly value: boolean }
  | { readonly kind: "date"; readonly ms: number; readonly time: boolean }
  | { readonly kind: "list"; readonly items: readonly FormulaValue[] };

type FormulaDate = Extract<FormulaValue, { kind: "date" }>;

export const EMPTY = { kind: "empty" } satisfies FormulaValue;

// Adding zero turns -0, which would read as "-0", into 0.
export const num = (value: number) =>
  (Number.isFinite(value) ? { kind: "number", value: value + 0 } : EMPTY) satisfies FormulaValue;

export const text = (value: string) => ({ kind: "text", value }) satisfies FormulaValue;

export const bool = (value: boolean) => ({ kind: "boolean", value }) satisfies FormulaValue;

export const list = (items: readonly FormulaValue[]) =>
  ({ kind: "list", items }) satisfies FormulaValue;

type Node =
  | { readonly type: "Literal"; readonly value: FormulaValue }
  | { readonly type: "Identifier"; readonly name: string }
  | { readonly type: "ArrayExpression"; readonly elements: readonly Node[] }
  | { readonly type: "UnaryExpression"; readonly operator: string; readonly argument: Node }
  | {
      readonly type: "BinaryExpression";
      readonly operator: string;
      readonly left: Node;
      readonly right: Node;
    }
  | {
      readonly type: "ConditionalExpression";
      readonly test: Node;
      readonly consequent: Node;
      readonly alternate: Node;
    }
  | { readonly type: "CallExpression"; readonly callee: Node; readonly arguments: readonly Node[] }
  | {
      readonly type: "MemberExpression";
      readonly computed: boolean;
      readonly object: Node;
      readonly property: Node;
    };

const literalSchema = z.union([
  z.string().transform((value) => text(value)),
  z.number().transform((value) => num(value)),
  z.boolean().transform((value) => bool(value)),
  z.null().transform(() => EMPTY),
]);

const nodeSchema: z.ZodType<Node> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("Literal"), value: literalSchema }),
    z.object({ name: z.string(), type: z.literal("Identifier") }),
    z.object({ elements: z.array(nodeSchema), type: z.literal("ArrayExpression") }),
    z.object({ argument: nodeSchema, operator: z.string(), type: z.literal("UnaryExpression") }),
    z.object({
      left: nodeSchema,
      operator: z.string(),
      right: nodeSchema,
      type: z.literal("BinaryExpression"),
    }),
    z.object({
      alternate: nodeSchema,
      consequent: nodeSchema,
      test: nodeSchema,
      type: z.literal("ConditionalExpression"),
    }),
    z.object({
      arguments: z.array(nodeSchema),
      callee: nodeSchema,
      type: z.literal("CallExpression"),
    }),
    z.object({
      computed: z.boolean(),
      object: nodeSchema,
      property: nodeSchema,
      type: z.literal("MemberExpression"),
    }),
  ]),
);

class FormulaError extends Error {
  override name = "FormulaError";
}

const refuse = (message: string) => {
  throw new FormulaError(message);
};

/** Stops the formula being run with this message, from inside its scope's prop(). */
export const refuseFormula = refuse;

export type ParsedFormula =
  | { readonly kind: "parsed"; readonly node: Node }
  | { readonly kind: "refused"; readonly message: string };

/** A formula's text read into its tree, or why it can't be. */
export const parseFormula = (source: string) => {
  if (source.trim() === "") {
    return { kind: "refused", message: "Write a formula." } satisfies ParsedFormula;
  }

  if (source.length > FORMULA_MAX) {
    return { kind: "refused", message: "This formula is too long." } satisfies ParsedFormula;
  }

  try {
    const read = nodeSchema.safeParse(jsep(source));

    return read.success
      ? ({ kind: "parsed", node: read.data } satisfies ParsedFormula)
      : ({
          kind: "refused",
          message: "This formula uses something formulas can't.",
        } satisfies ParsedFormula);
  } catch (error) {
    return {
      kind: "refused",
      message: error instanceof Error ? error.message : "This formula can't be read.",
    } satisfies ParsedFormula;
  }
};

const pad = (part: number) => String(part).padStart(2, "0");

const dayText = (at: Date) =>
  `${String(at.getFullYear())}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;

const dateText = ({ ms, time }: FormulaDate) => {
  const at = new Date(ms);

  return time ? `${dayText(at)}T${pad(at.getHours())}:${pad(at.getMinutes())}` : dayText(at);
};

export const toText = (value: FormulaValue): string => {
  switch (value.kind) {
    case "empty": {
      return "";
    }

    case "number": {
      return String(Number(value.value.toFixed(10)));
    }

    case "text": {
      return value.value;
    }

    case "boolean": {
      return value.value ? "true" : "false";
    }

    case "date": {
      return dateText(value);
    }

    case "list": {
      return value.items.map((each) => toText(each)).join(", ");
    }

    default: {
      throw new Error(`unexpected ${String(value satisfies never)}`);
    }
  }
};

const toNumber = (value: FormulaValue) => {
  switch (value.kind) {
    case "empty": {
      return 0;
    }

    case "number": {
      return value.value;
    }

    case "boolean": {
      return value.value ? 1 : 0;
    }

    case "date": {
      return value.ms;
    }

    case "text":
    case "list": {
      const read = value.kind === "text" && value.value.trim() === "" ? 0 : Number(toText(value));

      return Number.isFinite(read) ? read : refuse(`“${toText(value)}” isn't a number.`);
    }

    default: {
      throw new Error(`unexpected ${String(value satisfies never)}`);
    }
  }
};

const truthy = (value: FormulaValue) => {
  switch (value.kind) {
    case "empty": {
      return false;
    }

    case "number": {
      return value.value !== 0;
    }

    case "text": {
      return value.value !== "";
    }

    case "boolean": {
      return value.value;
    }

    case "date": {
      return true;
    }

    case "list": {
      return value.items.length > 0;
    }

    default: {
      throw new Error(`unexpected ${String(value satisfies never)}`);
    }
  }
};

const isEmptyValue = (value: FormulaValue) =>
  value.kind === "empty" ||
  (value.kind === "text" && value.value === "") ||
  (value.kind === "list" && value.items.length === 0);

const sameValue = (a: FormulaValue, b: FormulaValue) => {
  if (a.kind === "date" || b.kind === "date") {
    return a.kind === "date" && b.kind === "date" && a.ms === b.ms;
  }

  if (a.kind === "number" && b.kind === "number") {
    return a.value === b.value;
  }

  return toText(a) === toText(b);
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

// A missing date is neither before nor after anything, so a file with no due date is never late.
const ordered = (a: FormulaValue, b: FormulaValue, test: (order: number) => boolean) =>
  (a.kind === "empty" && b.kind === "date") || (a.kind === "date" && b.kind === "empty")
    ? false
    : test(compare(a, b));

const compare = (a: FormulaValue, b: FormulaValue) =>
  a.kind === "text" && b.kind === "text"
    ? collator.compare(a.value, b.value)
    : toNumber(a) - toNumber(b);

const itemsOf = (value: FormulaValue) => {
  if (value.kind === "list") {
    return value.items;
  }

  return value.kind === "empty" ? [] : [value];
};

const dateOf = (value: FormulaValue) => {
  if (value.kind === "date") {
    return value;
  }

  if (value.kind === "text") {
    return textDate(value.value.trim()) ?? refuse(`“${value.value}” isn't a date.`);
  }

  return value.kind === "empty" ? null : refuse(`“${toText(value)}” isn't a date.`);
};

const UNITS = ["years", "quarters", "months", "weeks", "days", "hours", "minutes"] as const;

type Unit = (typeof UNITS)[number];

const unitOf = (value: FormulaValue) => {
  const word = toText(value).toLowerCase();
  const unit = UNITS.find((each) => each === word || each === `${word}s`);

  return unit ?? refuse(`Use a unit like days, weeks, months or years, not “${word}”.`);
};

// The 31st moved to a shorter month is that month's last day, not a day in the one after.
const addMonths = (at: Date, by: number) => {
  const day = at.getDate();

  at.setDate(1);
  at.setMonth(at.getMonth() + by);

  return at.setDate(Math.min(day, new Date(at.getFullYear(), at.getMonth() + 1, 0).getDate()));
};

const SHIFTS = {
  days: (at: Date, by: number) => at.setDate(at.getDate() + by),
  hours: (at: Date, by: number) => at.setHours(at.getHours() + by),
  minutes: (at: Date, by: number) => at.setMinutes(at.getMinutes() + by),
  months: addMonths,
  quarters: (at: Date, by: number) => addMonths(at, by * 3),
  weeks: (at: Date, by: number) => at.setDate(at.getDate() + by * 7),
  years: (at: Date, by: number) => addMonths(at, by * 12),
} satisfies Record<Unit, (at: Date, by: number) => number>;

const shifted = (date: FormulaDate, count: number, unit: Unit) => {
  const at = new Date(date.ms);

  SHIFTS[unit](at, Math.trunc(count));

  return {
    kind: "date",
    ms: at.getTime(),
    time: date.time || unit === "hours" || unit === "minutes",
  } satisfies FormulaValue;
};

const UNIT_MS = { days: 86_400_000, hours: 3_600_000, minutes: 60_000, weeks: 604_800_000 };

// The time a clock on the wall would show, so a day is 24 hours even when the clocks change.
const wallMs = (ms: number) => ms - new Date(ms).getTimezoneOffset() * UNIT_MS.minutes;

// Whole months from b on to a later a.
const monthsSince = (a: Date, b: Date) =>
  (a.getFullYear() - b.getFullYear()) * 12 +
  a.getMonth() -
  b.getMonth() -
  (a.getDate() < b.getDate() ? 1 : 0);

const between = (a: FormulaDate, b: FormulaDate, unit: Unit) => {
  const from = new Date(b.ms);
  const to = new Date(a.ms);
  const months = a.ms < b.ms ? -monthsSince(from, to) : monthsSince(to, from);

  switch (unit) {
    case "years": {
      return Math.trunc(months / 12);
    }

    case "quarters": {
      return Math.trunc(months / 3);
    }

    case "months": {
      return months;
    }

    case "weeks":
    case "days": {
      return Math.trunc((wallMs(a.ms) - wallMs(b.ms)) / UNIT_MS[unit]);
    }

    case "hours":
    case "minutes": {
      return Math.trunc((a.ms - b.ms) / UNIT_MS[unit]);
    }

    default: {
      throw new Error(`unexpected ${String(unit satisfies never)}`);
    }
  }
};

const MONTHS = new Intl.DateTimeFormat(undefined, { month: "long" });

const SHORT_MONTHS = new Intl.DateTimeFormat(undefined, { month: "short" });

const WEEKDAYS = new Intl.DateTimeFormat(undefined, { weekday: "long" });

const SHORT_WEEKDAYS = new Intl.DateTimeFormat(undefined, { weekday: "short" });

const DATE_TOKENS = /YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|HH|H|hh|h|mm|A/gu;

const hour12 = (at: Date) => (at.getHours() % 12 === 0 ? 12 : at.getHours() % 12);

const TOKEN_TEXTS = new Map<string, (at: Date) => string>([
  ["YYYY", (at) => String(at.getFullYear())],
  ["YY", (at) => String(at.getFullYear()).slice(-2)],
  ["MMMM", (at) => MONTHS.format(at)],
  ["MMM", (at) => SHORT_MONTHS.format(at)],
  ["MM", (at) => pad(at.getMonth() + 1)],
  ["M", (at) => String(at.getMonth() + 1)],
  ["DD", (at) => pad(at.getDate())],
  ["D", (at) => String(at.getDate())],
  ["dddd", (at) => WEEKDAYS.format(at)],
  ["ddd", (at) => SHORT_WEEKDAYS.format(at)],
  ["HH", (at) => pad(at.getHours())],
  ["H", (at) => String(at.getHours())],
  ["hh", (at) => pad(hour12(at))],
  ["h", (at) => String(hour12(at))],
  ["mm", (at) => pad(at.getMinutes())],
  ["A", (at) => (at.getHours() < 12 ? "AM" : "PM")],
]);

const formatDate = (date: FormulaDate, pattern: string) => {
  const at = new Date(date.ms);

  return pattern.replaceAll(DATE_TOKENS, (token) => TOKEN_TEXTS.get(token)?.(at) ?? token);
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}/u;

/** A text read as a date: a day, or a day and a time. */
export const textDate = (written: string) => {
  if (!DAY_RE.test(written)) {
    return null;
  }

  const [year = 0, month = 1, day = 1] = written.slice(0, 10).split("-").map(Number);
  const [hours = 0, minutes = 0] = written.slice(11, 16).split(":").map(Number);
  const time = written.length >= 16;
  const ms = new Date(year, month - 1, day, time ? hours : 0, time ? minutes : 0).getTime();

  return Number.isNaN(ms) ? null : ({ kind: "date", ms, time } satisfies FormulaValue);
};

const isoWeek = (date: FormulaDate) => {
  const at = new Date(date.ms);

  const thursday = new Date(
    at.getFullYear(),
    at.getMonth(),
    at.getDate() + 3 - ((at.getDay() + 6) % 7),
  );

  const firstThursday = new Date(thursday.getFullYear(), 0, 4);

  return 1 + Math.round((thursday.getTime() - firstThursday.getTime()) / UNIT_MS.weeks);
};

const numbersIn = (args: readonly FormulaValue[]) =>
  args.flatMap((value) => itemsOf(value)).map((each) => toNumber(each));

const median = (numbers: readonly number[]) => {
  const sorted = numbers.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length === 0) {
    return EMPTY;
  }

  return num(
    sorted.length % 2 === 1
      ? (sorted[middle] ?? 0)
      : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2,
  );
};

const arg = (args: readonly FormulaValue[], index: number) => args[index] ?? EMPTY;

const textArg = (args: readonly FormulaValue[], index: number) => toText(arg(args, index));

const numberArg = (args: readonly FormulaValue[], index: number) => toNumber(arg(args, index));

const listArg = (args: readonly FormulaValue[], index: number) => itemsOf(arg(args, index));

const onDate = (args: readonly FormulaValue[], read: (at: Date, date: FormulaDate) => number) => {
  const date = dateOf(arg(args, 0));

  return date === null ? EMPTY : num(read(new Date(date.ms), date));
};

const dateShift = (args: readonly FormulaValue[], sign: number) => {
  const date = dateOf(arg(args, 0));

  return date === null ? EMPTY : shifted(date, sign * numberArg(args, 1), unitOf(arg(args, 2)));
};

const contains = (args: readonly FormulaValue[]) => {
  const held = arg(args, 0);

  return bool(
    held.kind === "list"
      ? held.items.some((each) => sameValue(each, arg(args, 1)))
      : toText(held).includes(textArg(args, 1)),
  );
};

const lengthOf = (value: FormulaValue) =>
  value.kind === "list" ? value.items.length : toText(value).length;

const today = (now: number) => {
  const day = new Date(now);

  return {
    kind: "date",
    ms: new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime(),
    time: false,
  } satisfies FormulaValue;
};

const mean = (numbers: readonly number[]) =>
  numbers.length === 0 ? EMPTY : num(numbers.reduce((t, n) => t + n, 0) / numbers.length);

type Fn = (args: readonly FormulaValue[], now: number) => FormulaValue;

const FUNCTIONS = new Map<string, Fn>([
  ["empty", (args) => bool(isEmptyValue(arg(args, 0)))],
  ["not", (args) => bool(!truthy(arg(args, 0)))],
  ["and", (args) => bool(args.every((each) => truthy(each)))],
  ["or", (args) => bool(args.some((each) => truthy(each)))],
  ["length", (args) => num(lengthOf(arg(args, 0)))],
  ["contains", contains],
  ["includes", (args) => bool(listArg(args, 0).some((each) => sameValue(each, arg(args, 1))))],
  [
    "concat",
    (args) =>
      args.every((each) => each.kind === "list")
        ? list(args.flatMap((each) => itemsOf(each)))
        : text(args.map((each) => toText(each)).join("")),
  ],
  [
    "join",
    (args) =>
      text(
        listArg(args, 0)
          .map((each) => toText(each))
          .join(args.length > 1 ? textArg(args, 1) : ", "),
      ),
  ],
  ["lower", (args) => text(textArg(args, 0).toLowerCase())],
  ["upper", (args) => text(textArg(args, 0).toUpperCase())],
  ["trim", (args) => text(textArg(args, 0).trim())],
  ["replace", (args) => text(textArg(args, 0).replace(textArg(args, 1), () => textArg(args, 2)))],
  [
    "replaceAll",
    (args) => text(textArg(args, 0).replaceAll(textArg(args, 1), () => textArg(args, 2))),
  ],
  [
    "substring",
    (args) =>
      text(
        textArg(args, 0).slice(
          numberArg(args, 1),
          args.length > 2 ? numberArg(args, 2) : undefined,
        ),
      ),
  ],
  [
    "split",
    (args) =>
      list(
        textArg(args, 0)
          .split(textArg(args, 1))
          .map((each) => text(each)),
      ),
  ],
  ["format", (args) => text(textArg(args, 0))],
  ["toNumber", (args) => num(numberArg(args, 0))],
  ["abs", (args) => num(Math.abs(numberArg(args, 0)))],
  ["ceil", (args) => num(Math.ceil(numberArg(args, 0)))],
  ["floor", (args) => num(Math.floor(numberArg(args, 0)))],
  [
    "round",
    (args) => {
      const scale = 10 ** Math.trunc(numberArg(args, 1));

      return num(Math.round(numberArg(args, 0) * scale) / scale);
    },
  ],
  ["sqrt", (args) => num(Math.sqrt(numberArg(args, 0)))],
  ["sign", (args) => num(Math.sign(numberArg(args, 0)))],
  ["pow", (args) => num(numberArg(args, 0) ** numberArg(args, 1))],
  ["mod", (args) => num(numberArg(args, 0) % numberArg(args, 1))],
  ["exp", (args) => num(Math.exp(numberArg(args, 0)))],
  ["ln", (args) => num(Math.log(numberArg(args, 0)))],
  ["log10", (args) => num(Math.log10(numberArg(args, 0)))],
  ["log2", (args) => num(Math.log2(numberArg(args, 0)))],
  ["min", (args) => (numbersIn(args).length === 0 ? EMPTY : num(Math.min(...numbersIn(args))))],
  ["max", (args) => (numbersIn(args).length === 0 ? EMPTY : num(Math.max(...numbersIn(args))))],
  ["sum", (args) => num(numbersIn(args).reduce((total, each) => total + each, 0))],
  ["mean", (args) => mean(numbersIn(args))],
  ["median", (args) => median(numbersIn(args))],
  ["now", (_args, now) => ({ kind: "date", ms: now, time: true }) satisfies FormulaValue],
  ["today", (_args, now) => today(now)],
  ["dateAdd", (args) => dateShift(args, 1)],
  ["dateSubtract", (args) => dateShift(args, -1)],
  [
    "dateBetween",
    (args) => {
      const a = dateOf(arg(args, 0));
      const b = dateOf(arg(args, 1));

      return a === null || b === null ? EMPTY : num(between(a, b, unitOf(arg(args, 2))));
    },
  ],
  [
    "formatDate",
    (args) => {
      const date = dateOf(arg(args, 0));

      return date === null
        ? EMPTY
        : text(formatDate(date, args.length > 1 ? textArg(args, 1) : "MMMM D, YYYY"));
    },
  ],
  ["parseDate", (args) => textDate(textArg(args, 0).trim()) ?? EMPTY],
  ["year", (args) => onDate(args, (day) => day.getFullYear())],
  ["month", (args) => onDate(args, (day) => day.getMonth() + 1)],
  ["date", (args) => onDate(args, (day) => day.getDate())],
  ["day", (args) => onDate(args, (day) => day.getDay())],
  ["hour", (args) => onDate(args, (day) => day.getHours())],
  ["minute", (args) => onDate(args, (day) => day.getMinutes())],
  ["week", (args) => onDate(args, (_day, date) => isoWeek(date))],
  ["at", (args) => listArg(args, 0).at(Math.trunc(numberArg(args, 1))) ?? EMPTY],
  ["first", (args) => listArg(args, 0).at(0) ?? EMPTY],
  ["last", (args) => listArg(args, 0).at(-1) ?? EMPTY],
  [
    "unique",
    (args) =>
      list(
        listArg(args, 0).filter(
          (each, index, all) => all.findIndex((other) => sameValue(other, each)) === index,
        ),
      ),
  ],
  ["sort", (args) => list(listArg(args, 0).toSorted(compare))],
  ["reverse", (args) => list(listArg(args, 0).toReversed())],
]);

/** The functions a formula can call, for the editor's hints. */
export const FORMULA_FUNCTIONS = ["prop", "if", "ifs", ...FUNCTIONS.keys()];

const CONSTANTS = new Map<string, FormulaValue>([
  ["pi", num(Math.PI)],
  ["e", num(Math.E)],
]);

const ARITHMETIC = new Map<string, (x: number, y: number) => number>([
  ["+", (x, y) => x + y],
  ["-", (x, y) => x - y],
  ["*", (x, y) => x * y],
  ["/", (x, y) => x / y],
  ["%", (x, y) => x % y],
  ["**", (x, y) => x ** y],
]);

const plus = (a: FormulaValue, b: FormulaValue) => {
  if (a.kind === "list" && b.kind === "list") {
    return list([...a.items, ...b.items]);
  }

  if (a.kind === "text" || b.kind === "text") {
    return text(toText(a) + toText(b));
  }

  return a.kind === "date" || b.kind === "date"
    ? refuse('Add to a date with dateAdd(date, 3, "days").')
    : num(toNumber(a) + toNumber(b));
};

const COMPARISONS = new Map<string, (a: FormulaValue, b: FormulaValue) => boolean>([
  ["==", sameValue],
  ["===", sameValue],
  ["!=", (a, b) => !sameValue(a, b)],
  ["!==", (a, b) => !sameValue(a, b)],
  ["<", (a, b) => ordered(a, b, (order) => order < 0)],
  [">", (a, b) => ordered(a, b, (order) => order > 0)],
  ["<=", (a, b) => ordered(a, b, (order) => order <= 0)],
  [">=", (a, b) => ordered(a, b, (order) => order >= 0)],
]);

const binary = (operator: string, a: FormulaValue, b: FormulaValue) => {
  const comparison = COMPARISONS.get(operator);

  if (comparison !== undefined) {
    return bool(comparison(a, b));
  }

  if (operator === "+") {
    return plus(a, b);
  }

  const math = ARITHMETIC.get(operator);

  return math === undefined
    ? refuse(`Formulas have no “${operator}”.`)
    : num(math(toNumber(a), toNumber(b)));
};

const unary = (operator: string, value: FormulaValue) => {
  if (operator === "!" || operator === "not") {
    return bool(!truthy(value));
  }

  if (operator === "-") {
    return num(-toNumber(value));
  }

  return operator === "+" ? num(toNumber(value)) : refuse(`Formulas have no “${operator}”.`);
};

export interface FormulaScope {
  /** A property, a built-in or another formula of the view, by name; undefined when none is. */
  readonly prop: (name: string) => FormulaValue | undefined;
  readonly now: number;
}

const MAX_STEPS = 20_000;

const evaluator = (scope: FormulaScope) => {
  let steps = 0;

  const run = (node: Node): FormulaValue => {
    steps += 1;

    if (steps > MAX_STEPS) {
      return refuse("This formula does too much.");
    }

    switch (node.type) {
      case "Literal": {
        return node.value;
      }

      case "Identifier": {
        return (
          CONSTANTS.get(node.name) ??
          refuse(`Formulas have no “${node.name}”. Use prop("${node.name}") for a property.`)
        );
      }

      case "ArrayExpression": {
        return list(node.elements.map((each) => run(each)));
      }

      case "UnaryExpression": {
        return unary(node.operator, run(node.argument));
      }

      case "BinaryExpression": {
        if (node.operator === "&&" || node.operator === "and") {
          return bool(truthy(run(node.left)) && truthy(run(node.right)));
        }

        if (node.operator === "||" || node.operator === "or") {
          return bool(truthy(run(node.left)) || truthy(run(node.right)));
        }

        return binary(node.operator, run(node.left), run(node.right));
      }

      case "ConditionalExpression": {
        return truthy(run(node.test)) ? run(node.consequent) : run(node.alternate);
      }

      case "CallExpression": {
        return call(node.callee, node.arguments);
      }

      case "MemberExpression": {
        return refuse("Call a function with brackets, like .length().");
      }

      default: {
        throw new Error(`unexpected ${String(node satisfies never)}`);
      }
    }
  };

  const ifs = (args: readonly Node[]) => {
    for (let index = 0; index + 1 < args.length; index += 2) {
      const test = args[index];
      const then = args[index + 1];

      if (test !== undefined && then !== undefined && truthy(run(test))) {
        return run(then);
      }
    }

    const otherwise = args.length % 2 === 1 ? args.at(-1) : undefined;

    return otherwise === undefined ? EMPTY : run(otherwise);
  };

  const named = (name: string, args: readonly Node[]) => {
    if (name === "if") {
      return ifs(args.slice(0, 3));
    }

    if (name === "ifs") {
      return ifs(args);
    }

    if (name === "prop") {
      const asked = toText(args[0] === undefined ? EMPTY : run(args[0]));

      return scope.prop(asked) ?? refuse(`There's no property “${asked}”.`);
    }

    const fn = FUNCTIONS.get(name) ?? refuse(`Formulas have no function “${name}”.`);

    return fn(
      args.map((each) => run(each)),
      scope.now,
    );
  };

  const call = (callee: Node, args: readonly Node[]): FormulaValue => {
    if (callee.type === "Identifier") {
      return named(callee.name, args);
    }

    // A method call reads as the function with its object first: x.upper() is upper(x).
    if (
      callee.type === "MemberExpression" &&
      !callee.computed &&
      callee.property.type === "Identifier"
    ) {
      return named(callee.property.name, [callee.object, ...args]);
    }

    return refuse("Call a function by its name.");
  };

  return run;
};

type FormulaResult =
  | { readonly kind: "value"; readonly value: FormulaValue }
  | { readonly kind: "refused"; readonly message: string };

/** A parsed formula run over one file. */
export const runFormula = (node: Node, scope: FormulaScope) => {
  try {
    return { kind: "value", value: evaluator(scope)(node) } satisfies FormulaResult;
  } catch (error) {
    if (error instanceof FormulaError) {
      return { kind: "refused", message: error.message } satisfies FormulaResult;
    }

    throw error;
  }
};

/** A result as a stored value reads: a date as a date property's value, a list as a list. */
export const formulaJson = (value: FormulaValue): JsonValue => {
  switch (value.kind) {
    case "empty": {
      return null;
    }

    case "number":
    case "text":
    case "boolean": {
      return value.value;
    }

    case "date": {
      return { end: null, start: dateText(value) };
    }

    case "list": {
      return value.items.map((each) => formulaJson(each));
    }

    default: {
      throw new Error(`unexpected ${String(value satisfies never)}`);
    }
  }
};
