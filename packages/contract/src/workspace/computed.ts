import { z } from "zod";

import type { JsonValue } from "./canonical-json.ts";
import {
  EMPTY,
  bool,
  formulaJson,
  list,
  num,
  parseFormula,
  refuseFormula,
  runFormula,
  text,
  textDate,
  toText,
} from "./formulas.ts";
import type { FormulaValue, ParsedFormula } from "./formulas.ts";
import { siteOf } from "./site.ts";
import { defNamed } from "./properties.ts";
import type { PropertyDef } from "./properties.ts";

/**
 * A view's computed columns (docs/adr/0010): formulas over a file's own properties, and rollups
 * over the files a relation points at. Nothing computed is stored; each is worked out wherever
 * the view is drawn.
 */

export const ROLLUP_CALCS = [
  "show",
  "count",
  "count_values",
  "unique",
  "sum",
  "average",
  "median",
  "min",
  "max",
  "earliest",
  "latest",
  "percent_checked",
] as const;

type RollupCalc = (typeof ROLLUP_CALCS)[number];

export interface ComputedRow {
  readonly id: string;
  readonly title: string;
  readonly kind: string;
  readonly url: string | null;
  readonly savedAt: number;
  readonly updatedAt: number;
  readonly properties: Readonly<Record<string, JsonValue>>;
}

export type Computed =
  | { readonly kind: "formula"; readonly name: string; readonly formula: string }
  | {
      readonly kind: "rollup";
      readonly name: string;
      readonly relation: string;
      // Null rolls up the related files' titles.
      readonly property: string | null;
      readonly calc: RollupCalc;
    };

const heldValue = (row: ComputedRow, name: string) => {
  const key = Object.keys(row.properties).find((held) => held.toLowerCase() === name.toLowerCase());

  return key === undefined ? null : (row.properties[key] ?? null);
};

const idsSchema = z.array(z.string());

const dateSchema = z.object({ start: z.string() });

/** A stored value as a formula reads it. */
const fromJson = (value: JsonValue): FormulaValue => {
  const written = z.string().safeParse(value);

  if (written.success) {
    return textDate(written.data) ?? text(written.data);
  }

  const number = z.number().safeParse(value);

  if (number.success) {
    return num(number.data);
  }

  const checked = z.boolean().safeParse(value);

  if (checked.success) {
    return bool(checked.data);
  }

  const date = dateSchema.safeParse(value);

  if (date.success) {
    return textDate(date.data.start) ?? EMPTY;
  }

  const many = z.array(z.json()).safeParse(value);

  return many.success ? list(many.data.map((each) => fromJson(each))) : EMPTY;
};

const readProperty = (
  row: ComputedRow,
  def: PropertyDef | null,
  name: string,
  related: ReadonlyMap<string, ComputedRow>,
) => {
  const value = heldValue(row, def?.name ?? name);

  if (def?.type === "relation") {
    const ids = idsSchema.safeParse(value).data ?? [];

    return list(
      ids.flatMap((id) => {
        const target = related.get(id);

        return target === undefined ? [] : [text(target.title)];
      }),
    );
  }

  if (def?.type === "text" || def?.type === "select" || def?.type === "status") {
    const written = z.string().safeParse(value);

    if (written.success) {
      return text(written.data);
    }

    return value === null ? EMPTY : text(toText(fromJson(value)));
  }

  return value === null ? EMPTY : fromJson(value);
};

const BUILT_INS = new Map<string, (row: ComputedRow) => FormulaValue>([
  ["title", (row) => text(row.title)],
  ["kind", (row) => text(row.kind)],
  ["site", (row) => text(siteOf(row.url) ?? "")],
  ["date saved", (row) => ({ kind: "date", ms: row.savedAt, time: true })],
  ["saved", (row) => ({ kind: "date", ms: row.savedAt, time: true })],
  ["last changed", (row) => ({ kind: "date", ms: row.updatedAt, time: true })],
  ["edited", (row) => ({ kind: "date", ms: row.updatedAt, time: true })],
]);

const relatedRows = (
  row: ComputedRow,
  relation: string,
  related: ReadonlyMap<string, ComputedRow>,
) =>
  (idsSchema.safeParse(heldValue(row, relation)).data ?? []).flatMap((id) => {
    const target = related.get(id);

    return target === undefined ? [] : [target];
  });

const itemsOf = (value: FormulaValue) => {
  if (value.kind === "list") {
    return value.items;
  }

  return value.kind === "empty" ? [] : [value];
};

const numbersOf = (values: readonly FormulaValue[]) =>
  values.flatMap((value) => (value.kind === "number" ? [value.value] : []));

const msOf = (values: readonly FormulaValue[]) =>
  values.flatMap((value) => (value.kind === "date" ? [value] : []));

const total = (numbers: readonly number[]) => numbers.reduce((sum, each) => sum + each, 0);

const middleOf = (numbers: readonly number[]) => {
  const sorted = numbers.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 1
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
};

const numeric = (numbers: readonly number[], read: (numbers: readonly number[]) => number) =>
  numbers.length === 0 ? EMPTY : num(read(numbers));

const CALCS = {
  average: (values) => numeric(numbersOf(values), (numbers) => total(numbers) / numbers.length),
  count: (_values, files) => num(files),
  count_values: (values) => num(values.length),
  earliest: (values) =>
    msOf(values)
      .toSorted((a, b) => a.ms - b.ms)
      .at(0) ?? EMPTY,
  latest: (values) =>
    msOf(values)
      .toSorted((a, b) => b.ms - a.ms)
      .at(0) ?? EMPTY,
  max: (values) => numeric(numbersOf(values), (numbers) => Math.max(...numbers)),
  median: (values) => numeric(numbersOf(values), middleOf),
  min: (values) => numeric(numbersOf(values), (numbers) => Math.min(...numbers)),
  percent_checked: (values, files) =>
    files === 0
      ? EMPTY
      : num(
          Math.round(
            (values.filter((value) => value.kind === "boolean" && value.value).length / files) *
              1000,
          ) / 10,
        ),
  show: (values) => list(values),
  sum: (values) => num(total(numbersOf(values))),
  unique: (values) => num(new Set(values.map((value) => toText(value).toLowerCase())).size),
} satisfies Record<RollupCalc, (values: readonly FormulaValue[], files: number) => FormulaValue>;

const rollup = (
  computed: Extract<Computed, { kind: "rollup" }>,
  row: ComputedRow,
  defs: readonly PropertyDef[],
  related: ReadonlyMap<string, ComputedRow>,
) => {
  const targets = relatedRows(row, computed.relation, related);
  const { property } = computed;
  const def = property === null ? null : defNamed(defs, property);

  const values = targets.flatMap((target) =>
    itemsOf(property === null ? text(target.title) : readProperty(target, def, property, related)),
  );

  return CALCS[computed.calc](values, targets.length);
};

/**
 * Each row's computed values by column name. A formula that can't be read or run leaves its cell
 * empty; a formula naming itself, directly or through another, does too.
 */
export const computeRows = ({
  computed,
  rows,
  defs,
  related,
  now,
}: {
  computed: readonly Computed[];
  rows: readonly ComputedRow[];
  defs: readonly PropertyDef[];
  related: ReadonlyMap<string, ComputedRow>;
  now: number;
}) => {
  const parsed = new Map<string, ParsedFormula>(
    computed.flatMap((each) =>
      each.kind === "formula" ? [[each.name.toLowerCase(), parseFormula(each.formula)]] : [],
    ),
  );

  return new Map(
    rows.map((row) => {
      const values = new Map<string, FormulaValue>();
      const visiting = new Set<string>();
      // Columns that couldn't be worked out, so a formula reading one can't either.
      const refused = new Set<string>();

      const valueOf = (column: Computed): FormulaValue => {
        const key = column.name.toLowerCase();
        const held = values.get(key);

        if (held !== undefined) {
          return held;
        }

        if (visiting.has(key)) {
          refused.add(key);

          return EMPTY;
        }

        visiting.add(key);

        const formula = parsed.get(key);
        let value: FormulaValue = EMPTY;

        if (column.kind === "rollup") {
          value = rollup(column, row, defs, related);
        } else if (formula?.kind === "parsed") {
          const result = runFormula(formula.node, { now, prop: read });

          value = result.kind === "value" ? result.value : EMPTY;

          if (result.kind === "refused") {
            refused.add(key);
          }
        } else {
          refused.add(key);
        }

        visiting.delete(key);
        values.set(key, value);

        return value;
      };

      const read = (name: string) => {
        const column = computed.find((each) => each.name.toLowerCase() === name.toLowerCase());

        if (column !== undefined) {
          const value = valueOf(column);

          return refused.has(column.name.toLowerCase())
            ? refuseFormula(`“${column.name}” can't be worked out.`)
            : value;
        }

        const def = defNamed(defs, name);

        if (def !== null || heldValue(row, name) !== null) {
          return readProperty(row, def, name, related);
        }

        return BUILT_INS.get(name.toLowerCase())?.(row);
      };

      const out: Record<string, JsonValue> = {};

      for (const column of computed) {
        out[column.name] = formulaJson(valueOf(column));
      }

      return [row.id, out];
    }),
  );
};
