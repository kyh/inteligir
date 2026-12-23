import { KIND_LABELS } from "@repo/client/workspace-labels";
import { FILE_KINDS } from "@repo/contract/files/file-kind";
import { PROPERTY_TYPES, defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { withComputed, withoutComputed } from "@repo/contract/workspace/view-mentions";
import type { View, ViewField } from "@repo/contract/workspace/views";
import { Button } from "@repo/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Checkbox } from "@repo/ui/components/checkbox";
import { fieldClasses } from "@repo/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";
import { cn } from "@repo/ui/lib/cn";
import {
  SwitchVertical01 as ArrowDownUpIcon,
  DotsHorizontal as DotsIcon,
  FilterFunnel01 as FilterIcon,
  LayoutAlt02 as LayoutIcon,
  Rows01 as GroupIcon,
  Settings01 as PropertiesIcon,
  Plus as PlusIcon,
  BarChart07 as ChartIcon,
  XClose as XIcon,
} from "@untitledui/icons";
import { useState } from "react";
import type { ReactNode } from "react";

import { AddProperty, TYPE_LABELS } from "./properties/add-property.tsx";
import { AutofillEditor, fillable } from "./properties/autofill-editor.tsx";
import { ComputedEditor } from "./computed-editor.tsx";
import { useViewHost } from "./view-host.tsx";
import {
  OP_LABELS,
  RELATIVE_DAY_LABELS,
  allFields,
  fieldFromKey,
  fieldKey,
  fieldLabel,
  fieldType,
  groupableFields,
  opsFor,
  ruleOn,
} from "./view-fields.ts";
import { dateField } from "./view-dates.ts";
import { sameField } from "./view-rows.ts";

type Rule = View["filter"]["rules"][number];

type Layout = View["layout"];

const LAYOUT_LABELS = {
  board: "Board",
  calendar: "Calendar",
  chart: "Chart",
  gallery: "Gallery",
  list: "List",
  table: "Table",
  timeline: "Timeline",
} satisfies Record<Layout, string>;

const SHOWN_LAYOUTS = [
  "table",
  "board",
  "list",
  "gallery",
  "calendar",
  "timeline",
  "chart",
] as const satisfies readonly Layout[];

const SELECT = cn(fieldClasses, "h-8 px-2");

const NONE = "";

interface ViewControlProps {
  readonly view: View;
  readonly defs: readonly PropertyDef[];
  readonly change: (next: View) => void;
}

const FieldSelect = ({
  fields,
  value,
  label,
  onChange,
  none,
}: {
  fields: readonly ViewField[];
  value: ViewField | null;
  label: string;
  onChange: (key: string) => void;
  none?: string;
}) => (
  <select
    aria-label={label}
    className={SELECT}
    value={value === null ? NONE : fieldKey(value)}
    onChange={(event) => {
      onChange(event.target.value);
    }}
  >
    {none === undefined ? null : <option value={NONE}>{none}</option>}
    {fields.map((on) => (
      <option key={fieldKey(on)} value={fieldKey(on)}>
        {fieldLabel(on)}
      </option>
    ))}
  </select>
);

const ValueInput = ({
  rule,
  defs,
  onChange,
}: {
  rule: Rule;
  defs: readonly PropertyDef[];
  onChange: (value: Rule["value"]) => void;
}) => {
  const type = fieldType(rule.on, defs);
  const def = "property" in rule.on ? defNamed(defs, rule.on.property) : null;
  const shown = rule.value === undefined ? "" : String(rule.value);

  if (rule.op === "is_empty" || rule.op === "is_not_empty") {
    return null;
  }

  if (def !== null && "options" in def) {
    return (
      <select
        aria-label="Value"
        className={SELECT}
        value={shown}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        <option value="">Pick an option</option>
        {def.options.map((option) => (
          <option key={option.name} value={option.name}>
            {option.name}
          </option>
        ))}
      </select>
    );
  }

  if (type === "checkbox") {
    return (
      <select
        aria-label="Value"
        className={SELECT}
        value={rule.value === true || rule.value === "true" ? "true" : "false"}
        onChange={(event) => {
          onChange(event.target.value === "true");
        }}
      >
        <option value="true">Checked</option>
        <option value="false">Unchecked</option>
      </select>
    );
  }

  if (type === "kind") {
    return (
      <select
        aria-label="Value"
        className={SELECT}
        value={shown}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        {FILE_KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {KIND_LABELS[kind]}
          </option>
        ))}
      </select>
    );
  }

  if (type === "date" || type === "instant") {
    const relative = Object.keys(RELATIVE_DAY_LABELS).includes(shown);

    return (
      <span className="flex gap-1">
        <select
          aria-label="Day"
          className={SELECT}
          value={relative ? shown : "exact"}
          onChange={(event) => {
            onChange(event.target.value === "exact" ? "" : event.target.value);
          }}
        >
          {Object.entries(RELATIVE_DAY_LABELS).map(([word, label]) => (
            <option key={word} value={word}>
              {label}
            </option>
          ))}
          <option value="exact">A date</option>
        </select>
        {relative ? null : (
          <input
            type="date"
            aria-label="Date"
            className={SELECT}
            value={shown}
            onChange={(event) => {
              onChange(event.target.value);
            }}
          />
        )}
      </span>
    );
  }

  return (
    <input
      key={fieldKey(rule.on)}
      type={type === "number" ? "number" : "text"}
      aria-label="Value"
      placeholder="Value"
      className={SELECT}
      defaultValue={shown}
      onBlur={(event) => {
        const typed = event.target.value;

        onChange(type === "number" && typed !== "" ? Number(typed) : typed);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
    />
  );
};

const FilterMenu = ({ view, defs, change }: ViewControlProps) => {
  const { rules, match } = view.filter;
  const fields = allFields(defs, view.computed);

  const setRules = (next: readonly Rule[]) => {
    change({ ...view, filter: { match, rules: [...next] } });
  };

  const setRule = (at: number, rule: Rule) => {
    setRules(rules.map((each, index) => (index === at ? rule : each)));
  };

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant={rules.length > 0 ? "secondary" : "ghost"} aria-label="Filter the view" />
        }
      >
        <FilterIcon />
        {rules.length > 0 ? `Filter ${String(rules.length)}` : "Filter"}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[34rem] max-w-[calc(100vw-2rem)] gap-2 rounded-2xl p-3"
      >
        {rules.length > 1 ? (
          <select
            aria-label="Files match"
            className={cn(SELECT, "w-auto self-start")}
            value={match}
            onChange={(event) => {
              change({
                ...view,
                filter: { match: event.target.value === "any" ? "any" : "all", rules },
              });
            }}
          >
            <option value="all">Files match every rule</option>
            <option value="any">Files match any rule</option>
          </select>
        ) : null}
        {rules.map((rule, at) => (
          <div key={at} className="grid grid-cols-[9rem_9rem_1fr_auto] items-center gap-1">
            <FieldSelect
              fields={fields}
              value={rule.on}
              label="Field"
              onChange={(key) => {
                const on = fieldFromKey(key, defs, view.computed);

                if (on !== null) {
                  setRule(at, ruleOn(on, defs));
                }
              }}
            />
            <select
              aria-label="Test"
              className={SELECT}
              value={rule.op}
              onChange={(event) => {
                const op = opsFor(fieldType(rule.on, defs)).find(
                  (each) => each === event.target.value,
                );

                if (op !== undefined) {
                  setRule(at, { ...rule, op });
                }
              }}
            >
              {opsFor(fieldType(rule.on, defs)).map((op) => (
                <option key={op} value={op}>
                  {OP_LABELS[op]}
                </option>
              ))}
            </select>
            <ValueInput
              rule={rule}
              defs={defs}
              onChange={(value) => {
                setRule(at, { ...rule, value });
              }}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove the rule"
              onClick={() => {
                setRules(rules.filter((_rule, index) => index !== at));
              }}
            >
              <XIcon />
            </Button>
          </div>
        ))}
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => {
            const [first] = fields;

            if (first !== undefined) {
              setRules([...rules, ruleOn(first, defs)]);
            }
          }}
        >
          <PlusIcon />
          Add a rule
        </Button>
      </PopoverContent>
    </Popover>
  );
};

const SortMenu = ({ view, defs, change }: ViewControlProps) => {
  const fields = allFields(defs, view.computed);

  const setSorts = (sorts: View["sorts"]) => {
    change({ ...view, sorts });
  };

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant={view.sorts.length > 0 ? "secondary" : "ghost"}
            aria-label="Sort the view"
          />
        }
      >
        <ArrowDownUpIcon />
        Sort
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 gap-2 rounded-2xl p-3">
        {view.sorts.map((sort, at) => (
          <div
            key={fieldKey(sort.on)}
            className="grid grid-cols-[1fr_9rem_auto] items-center gap-1"
          >
            <FieldSelect
              fields={fields}
              value={sort.on}
              label="Sort by"
              onChange={(key) => {
                const on = fieldFromKey(key, defs, view.computed);

                if (on !== null) {
                  setSorts(
                    view.sorts.map((each, index) => (index === at ? { ...each, on } : each)),
                  );
                }
              }}
            />
            <select
              aria-label="Order"
              className={SELECT}
              value={sort.direction}
              onChange={(event) => {
                const direction = event.target.value === "desc" ? "desc" : "asc";
                setSorts(
                  view.sorts.map((each, index) => (index === at ? { ...each, direction } : each)),
                );
              }}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove the sort"
              onClick={() => {
                setSorts(view.sorts.filter((_sort, index) => index !== at));
              }}
            >
              <XIcon />
            </Button>
          </div>
        ))}
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => {
            const free = fields.find((on) => !view.sorts.some((sort) => sameField(sort.on, on)));

            if (free !== undefined) {
              setSorts([...view.sorts, { direction: "asc", on: free }]);
            }
          }}
        >
          <PlusIcon />
          Add a sort
        </Button>
      </PopoverContent>
    </Popover>
  );
};

const GroupMenu = ({ view, defs, change }: ViewControlProps) => (
  <Popover>
    <PopoverTrigger
      render={
        <Button
          variant={view.groupBy === null ? "ghost" : "secondary"}
          aria-label="Group the view"
        />
      }
    >
      <GroupIcon />
      Group
    </PopoverTrigger>
    <PopoverContent align="end" className="w-72 gap-2 rounded-2xl p-3">
      <FieldSelect
        fields={groupableFields(defs, view.computed)}
        value={view.groupBy}
        label="Group by"
        none="No grouping"
        onChange={(key) => {
          change({ ...view, groupBy: fieldFromKey(key, defs, view.computed) });
        }}
      />
    </PopoverContent>
  </Popover>
);

const PropertyMenu = ({ def, onFill }: { def: PropertyDef; onFill: () => void }) => {
  const host = useViewHost();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={`${def.name} settings`} />}
      >
        <DotsIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => {
            host.renameProperty(def);
          }}
        >
          Rename…
        </DropdownMenuItem>
        {fillable(def) ? (
          <DropdownMenuItem onClick={onFill}>
            {def.autofill === undefined ? "Fill automatically…" : "Automatic filling…"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Type</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={def.type}
            onValueChange={(value) => {
              const type = PROPERTY_TYPES.find((each) => each === value);

              if (type !== undefined && type !== def.type) {
                host.retypeProperty(def, type);
              }
            }}
          >
            {PROPERTY_TYPES.map((type) => (
              <DropdownMenuRadioItem key={type} value={type}>
                {TYPE_LABELS[type]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            host.removeProperty(def.name);
          }}
        >
          Delete property…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const ComputedMenu = ({
  view,
  column,
  change,
  onEdit,
}: {
  view: View;
  column: View["computed"][number];
  change: (view: View) => void;
  onEdit: () => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={<Button variant="ghost" size="icon" aria-label={`${column.name} settings`} />}
    >
      <DotsIcon />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onClick={onEdit}>Edit…</DropdownMenuItem>
      <DropdownMenuItem
        onClick={() => {
          change(withoutComputed(view, column));
        }}
      >
        Delete column
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

interface Editing {
  readonly kind: View["computed"][number]["kind"];
  readonly was: View["computed"][number] | null;
}

const PropertiesMenu = ({
  view,
  defs,
  change,
  shown,
}: ViewControlProps & { shown: readonly ViewField[] }) => {
  const host = useViewHost();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [filling, setFilling] = useState<string | null>(null);
  const filled = filling === null ? null : defNamed(defs, filling);
  const isShown = (on: ViewField) => shown.some((each) => sameField(each, on));

  const toggle = (on: ViewField) => {
    change({
      ...view,
      columns: isShown(on) ? shown.filter((each) => !sameField(each, on)) : [...shown, on],
    });
  };

  const builtIns = allFields([]).filter((on) => !("field" in on && on.field === "title"));

  const row = (on: ViewField, trailing: ReactNode) => (
    <div key={fieldKey(on)} className="flex h-8 items-center gap-2 px-1.5">
      <Checkbox
        checked={isShown(on)}
        onCheckedChange={() => {
          toggle(on);
        }}
        aria-label={`Show ${fieldLabel(on)}`}
      />
      <span className="min-w-0 flex-1 truncate text-body">{fieldLabel(on)}</span>
      {trailing}
    </div>
  );

  const fillingEditor =
    filled !== null && fillable(filled) ? (
      <AutofillEditor
        def={filled}
        view={view}
        onCancel={() => {
          setFilling(null);
        }}
        onSave={(saved) => {
          host.saveProperty({ name: filled.name, property: saved });
          setFilling(null);
        }}
      />
    ) : null;

  return (
    <Popover
      onOpenChange={(open) => {
        if (!open) {
          setEditing(null);
          setFilling(null);
        }
      }}
    >
      <PopoverTrigger render={<Button variant="ghost" aria-label="Properties the view shows" />}>
        <PropertiesIcon />
        Properties
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-1 rounded-2xl p-2">
        {fillingEditor ??
          (editing === null ? (
            <>
              {builtIns.map((on) => row(on, null))}
              {defs.map((def) =>
                row(
                  { property: def.name },
                  <>
                    <span className="text-caption text-muted-foreground">
                      {TYPE_LABELS[def.type]}
                    </span>
                    <PropertyMenu
                      def={def}
                      onFill={() => {
                        setFilling(def.name);
                      }}
                    />
                  </>,
                ),
              )}
              {view.computed.map((column) =>
                row(
                  { computed: column.name },
                  <>
                    <span className="text-caption text-muted-foreground">
                      {column.kind === "formula" ? "Formula" : "Rollup"}
                    </span>
                    <ComputedMenu
                      view={view}
                      column={column}
                      change={change}
                      onEdit={() => {
                        setEditing({ kind: column.kind, was: column });
                      }}
                    />
                  </>,
                ),
              )}
              <div className="flex flex-wrap gap-1 px-1.5 pt-1">
                <AddProperty
                  defs={defs}
                  held={shown.flatMap((on) => ("property" in on ? [on.property] : []))}
                  trigger={
                    <>
                      <PlusIcon className="size-3.5" />
                      New property
                    </>
                  }
                  onPick={(name, made) => {
                    if (made !== null) {
                      host.saveProperty({ name, property: made });
                    }

                    change({ ...view, columns: [...shown, { property: name }] });
                  }}
                />
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditing({ kind: "formula", was: null });
                  }}
                >
                  <PlusIcon className="size-3.5" />
                  Formula
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditing({ kind: "rollup", was: null });
                  }}
                >
                  <PlusIcon className="size-3.5" />
                  Rollup
                </Button>
              </div>
            </>
          ) : (
            <ComputedEditor
              view={view}
              defs={defs}
              kind={editing.kind}
              was={editing.was}
              onCancel={() => {
                setEditing(null);
              }}
              onSave={(saved) => {
                change(
                  withComputed(
                    editing.was === null ? { ...view, columns: [...shown] } : view,
                    saved,
                    editing.was,
                  ),
                );
                setEditing(null);
              }}
            />
          ))}
      </PopoverContent>
    </Popover>
  );
};

const DateMenu = ({ view, defs, change }: ViewControlProps) => {
  const dates = defs.filter((def) => def.type === "date");
  const held = dateField(view, defs);

  return (
    <select
      aria-label="Date"
      className={cn(SELECT, "w-auto")}
      value={held?.name ?? NONE}
      onChange={(event) => {
        change({ ...view, dateBy: event.target.value === NONE ? null : event.target.value });
      }}
    >
      {held === null ? <option value={NONE}>No date property</option> : null}
      {dates.map((def) => (
        <option key={def.name} value={def.name}>
          By {def.name}
        </option>
      ))}
    </select>
  );
};

const CHART_KINDS = { bar: "Bars", donut: "Donut", line: "Line" } as const;

const ChartMenu = ({ view, defs, change }: ViewControlProps) => {
  const chart = view.chart ?? { kind: "bar", value: { kind: "count" } };
  const numbers = defs.filter((def) => def.type === "number");

  const valueKey =
    chart.value.kind === "count" ? "count" : `${chart.value.kind}:${chart.value.property}`;

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" aria-label="Chart settings" />}>
        <ChartIcon />
        {CHART_KINDS[chart.kind]}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 gap-2 rounded-2xl p-3">
        <select
          aria-label="Chart"
          className={SELECT}
          value={chart.kind}
          onChange={(event) => {
            const kind = Object.keys(CHART_KINDS).find((each) => each === event.target.value);

            if (kind === "bar" || kind === "line" || kind === "donut") {
              change({ ...view, chart: { ...chart, kind } });
            }
          }}
        >
          {Object.entries(CHART_KINDS).map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Measure"
          className={SELECT}
          value={valueKey}
          onChange={(event) => {
            const picked = event.target.value;
            const colon = picked.indexOf(":");
            const kind = colon === -1 ? picked : picked.slice(0, colon);
            const property = colon === -1 ? "" : picked.slice(colon + 1);

            change({
              ...view,
              chart: {
                ...chart,
                value:
                  (kind === "sum" || kind === "average") && property !== ""
                    ? { kind, property }
                    : { kind: "count" },
              },
            });
          }}
        >
          <option value="count">Count files</option>
          {numbers.flatMap((def) => [
            <option key={`sum:${def.name}`} value={`sum:${def.name}`}>
              Total {def.name}
            </option>,
            <option key={`average:${def.name}`} value={`average:${def.name}`}>
              Average {def.name}
            </option>,
          ])}
        </select>
      </PopoverContent>
    </Popover>
  );
};

const ViewMenu = ({ view }: { view: View }) => {
  const host = useViewHost();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label="View settings" />}
      >
        <DotsIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() => {
            host.renameView(view);
          }}
        >
          Rename view…
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            host.removeView(view);
          }}
        >
          Delete view…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const LayoutMenu = ({ view, change }: Omit<ViewControlProps, "defs">) => (
  <DropdownMenu>
    <DropdownMenuTrigger render={<Button variant="ghost" aria-label="Layout" />}>
      <LayoutIcon />
      {LAYOUT_LABELS[view.layout]}
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup
        value={view.layout}
        onValueChange={(value) => {
          const layout = SHOWN_LAYOUTS.find((each) => each === value);

          if (layout !== undefined) {
            change({ ...view, layout });
          }
        }}
      >
        {SHOWN_LAYOUTS.map((layout) => (
          <DropdownMenuRadioItem key={layout} value={layout}>
            {LAYOUT_LABELS[layout]}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);

/** A view's controls: its layout, filter, sorts, grouping, the properties it shows, itself. */
export const ViewToolbar = ({
  view,
  defs,
  shown,
  children,
}: {
  view: View;
  defs: readonly PropertyDef[];
  shown: readonly ViewField[];
  children?: ReactNode;
}) => {
  const host = useViewHost();
  const change = host.changeView;

  return (
    <div className="ml-auto flex items-center gap-1">
      <LayoutMenu view={view} change={change} />
      {view.layout === "calendar" || view.layout === "timeline" ? (
        <DateMenu view={view} defs={defs} change={change} />
      ) : null}
      {view.layout === "chart" ? <ChartMenu view={view} defs={defs} change={change} /> : null}
      <FilterMenu view={view} defs={defs} change={change} />
      <SortMenu view={view} defs={defs} change={change} />
      <GroupMenu view={view} defs={defs} change={change} />
      <PropertiesMenu view={view} defs={defs} change={change} shown={shown} />
      <ViewMenu view={view} />
      {children}
    </div>
  );
};
