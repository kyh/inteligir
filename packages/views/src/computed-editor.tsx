import { ROLLUP_CALCS } from "@repo/contract/workspace/computed";
import { FORMULA_FUNCTIONS, parseFormula } from "@repo/contract/workspace/formulas";
import { defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import type { View, ViewField } from "@repo/contract/workspace/views";
import { propertyKeySchema } from "@repo/contract/workspace/workspace-file";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Textarea } from "@repo/ui/components/textarea";
import { useState } from "react";

type Computed = View["computed"][number];

type RollupCalc = Extract<Computed, { kind: "rollup" }>["calc"];

const CALC_LABELS = {
  average: "Average",
  count: "Count files",
  count_values: "Count values",
  earliest: "Earliest date",
  latest: "Latest date",
  max: "Largest",
  median: "Median",
  min: "Smallest",
  percent_checked: "Percent checked",
  show: "Show them",
  sum: "Total",
  unique: "Count different values",
} satisfies Record<RollupCalc, string>;

const SELECT =
  "h-8 w-full rounded-md border border-border bg-card px-2 text-body focus-visible:ring-1 focus-visible:outline-none";

const TITLE = "";

const renamedIn = (on: ViewField, from: string, to: string) =>
  "computed" in on && on.computed.toLowerCase() === from.toLowerCase() ? { computed: to } : on;

/** A view with one computed column saved in place of another, every mention of it following. */
export const withComputed = (view: View, saved: Computed, was: Computed | null) => {
  if (was === null) {
    return {
      ...view,
      columns: [...view.columns, { computed: saved.name }],
      computed: [...view.computed, saved],
    } satisfies View;
  }

  const follow = (on: ViewField) => renamedIn(on, was.name, saved.name);

  return {
    ...view,
    columns: view.columns.map(follow),
    computed: view.computed.map((each) => (each === was ? saved : each)),
    filter: {
      ...view.filter,
      rules: view.filter.rules.map((rule) => ({ ...rule, on: follow(rule.on) })),
    },
    groupBy: view.groupBy === null ? null : follow(view.groupBy),
    sorts: view.sorts.map((sort) => ({ ...sort, on: follow(sort.on) })),
  } satisfies View;
};

/** A view without one computed column, nor any mention of it. */
export const withoutComputed = (view: View, gone: Computed) => {
  const kept = (on: ViewField) =>
    !("computed" in on && on.computed.toLowerCase() === gone.name.toLowerCase());

  return {
    ...view,
    columns: view.columns.filter(kept),
    computed: view.computed.filter((each) => each !== gone),
    filter: { ...view.filter, rules: view.filter.rules.filter((rule) => kept(rule.on)) },
    groupBy: view.groupBy !== null && kept(view.groupBy) ? view.groupBy : null,
    sorts: view.sorts.filter((sort) => kept(sort.on)),
  } satisfies View;
};

const nameRefusal = (
  name: string,
  view: View,
  defs: readonly PropertyDef[],
  was: Computed | null,
) => {
  if (!propertyKeySchema.safeParse(name).success) {
    return "Give it a name.";
  }

  const taken =
    defNamed(defs, name) !== null ||
    view.computed.some((each) => each !== was && each.name.toLowerCase() === name.toLowerCase());

  return taken ? "A property or column already has that name." : null;
};

interface Draft {
  readonly name: string;
  readonly formula: string;
  readonly relation: string;
  readonly property: string;
  readonly calc: RollupCalc;
}

const draftOf = (was: Computed | null, kind: Computed["kind"], relation: string) => {
  const fresh = {
    calc: "count",
    formula: "",
    name: kind === "formula" ? "Formula" : "Rollup",
    property: TITLE,
    relation,
  } satisfies Draft;

  if (was === null) {
    return fresh;
  }

  return was.kind === "formula"
    ? ({ ...fresh, formula: was.formula, name: was.name } satisfies Draft)
    : ({
        ...fresh,
        calc: was.calc,
        name: was.name,
        property: was.property ?? TITLE,
        relation: was.relation,
      } satisfies Draft);
};

const savedOf = (kind: Computed["kind"], draft: Draft) =>
  kind === "formula"
    ? ({ formula: draft.formula, kind, name: draft.name.trim() } satisfies Computed)
    : ({
        calc: draft.calc,
        kind,
        name: draft.name.trim(),
        property: draft.property === TITLE ? null : draft.property,
        relation: draft.relation,
      } satisfies Computed);

const refusalOf = (
  kind: Computed["kind"],
  draft: Draft,
  context: { view: View; defs: readonly PropertyDef[]; was: Computed | null },
) => {
  const named = nameRefusal(draft.name.trim(), context.view, context.defs, context.was);

  if (named !== null) {
    return named;
  }

  if (kind === "rollup") {
    return draft.relation === "" ? "Add a relation property first." : null;
  }

  const parsed = parseFormula(draft.formula);

  return parsed.kind === "refused" ? parsed.message : null;
};

const RollupFields = ({
  defs,
  draft,
  set,
}: {
  defs: readonly PropertyDef[];
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
}) => (
  <>
    <select
      aria-label="Relation"
      className={SELECT}
      value={draft.relation}
      onChange={(event) => {
        set({ relation: event.target.value });
      }}
    >
      {defs
        .filter((def) => def.type === "relation")
        .map((def) => (
          <option key={def.name} value={def.name}>
            Through {def.name}
          </option>
        ))}
    </select>
    <select
      aria-label="Property"
      className={SELECT}
      value={draft.property}
      onChange={(event) => {
        set({ property: event.target.value });
      }}
    >
      <option value={TITLE}>Title</option>
      {defs.map((def) => (
        <option key={def.name} value={def.name}>
          {def.name}
        </option>
      ))}
    </select>
    <select
      aria-label="Calculate"
      className={SELECT}
      value={draft.calc}
      onChange={(event) => {
        const picked = ROLLUP_CALCS.find((each) => each === event.target.value);

        if (picked !== undefined) {
          set({ calc: picked });
        }
      }}
    >
      {ROLLUP_CALCS.map((each) => (
        <option key={each} value={each}>
          {CALC_LABELS[each]}
        </option>
      ))}
    </select>
  </>
);

const FORMULA_HINT = `Read a property with prop("Name"). Functions: ${FORMULA_FUNCTIONS.slice(0, 12).join(", ")}, and more.`;

/** Writes a formula column or a rollup column, new or held, for its view. */
export const ComputedEditor = ({
  view,
  defs,
  kind,
  was,
  onSave,
  onCancel,
}: {
  view: View;
  defs: readonly PropertyDef[];
  kind: Computed["kind"];
  was: Computed | null;
  onSave: (saved: Computed) => void;
  onCancel: () => void;
}) => {
  const firstRelation = defs.find((def) => def.type === "relation")?.name ?? "";
  const [draft, setDraft] = useState(() => draftOf(was, kind, firstRelation));
  const refusal = refusalOf(kind, draft, { defs, view, was });

  const set = (patch: Partial<Draft>) => {
    setDraft((held) => ({ ...held, ...patch }));
  };

  return (
    <form
      className="flex flex-col gap-2 p-1"
      onSubmit={(event) => {
        event.preventDefault();

        if (refusal === null) {
          onSave(savedOf(kind, draft));
        }
      }}
    >
      <Input
        autoFocus
        aria-label="Column name"
        value={draft.name}
        onChange={(event) => {
          set({ name: event.target.value });
        }}
        className="h-8"
      />
      {kind === "formula" ? (
        <>
          <Textarea
            aria-label="Formula"
            value={draft.formula}
            placeholder='prop("Points") * 2'
            spellCheck={false}
            onChange={(event) => {
              set({ formula: event.target.value });
            }}
            className="min-h-20 font-mono text-caption"
          />
          <p className="m-0 text-caption text-muted-foreground">{FORMULA_HINT}</p>
        </>
      ) : (
        <RollupFields defs={defs} draft={draft} set={set} />
      )}
      {refusal === null ? null : (
        <output className="text-caption text-destructive">{refusal}</output>
      )}
      <div className="flex justify-end gap-1.5">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={refusal !== null}>
          Save
        </Button>
      </div>
    </form>
  );
};
