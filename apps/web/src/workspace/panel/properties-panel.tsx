import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import { defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { useState } from "react";

import { AddProperty } from "../properties/add-property.tsx";
import { PropertyEditor } from "../properties/property-editor.tsx";
import { propertyOp } from "../properties/property-op.ts";

type Properties = WorkspaceFileFields["properties"];

const PropertyRow = ({
  name,
  def,
  value,
  onCommit,
}: {
  name: string;
  def: PropertyDef | null;
  value: JsonValue | undefined;
  onCommit: (next: JsonValue | null) => void;
}) => (
  <div className="group grid grid-cols-[6rem_1fr] items-start gap-3">
    <span className="truncate pt-1.5 text-caption text-muted-foreground" title={name}>
      {name}
    </span>
    <div className="flex items-start gap-1">
      <div className="min-w-0 flex-1">
        <PropertyEditor def={def} label={name} value={value} onCommit={onCommit} />
      </div>
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={() => {
          onCommit(null);
        }}
        className="mt-1 rounded-[4px] px-1 text-body text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
      >
        Remove
      </button>
    </div>
  </div>
);

/** A file's properties, each edited as its type, and any the workspace types added to it. */
export const PropertiesPanel = ({
  properties,
  defs,
  onWrite,
  onMake,
}: {
  properties: Properties;
  defs: readonly PropertyDef[];
  onWrite: (op: PropertyOp) => void;
  onMake: (def: PropertyDef) => void;
}) => {
  // Names picked to add that hold no value yet: a file keeps only properties with values.
  const [adding, setAdding] = useState<readonly string[]>([]);
  const held = Object.keys(properties);
  const isHeld = (name: string) => held.some((key) => key.toLowerCase() === name.toLowerCase());
  const names = [...held, ...adding.filter((name) => !isHeld(name))];

  return (
    <div className="flex flex-col gap-0.5">
      {names.map((name) => (
        <PropertyRow
          key={name}
          name={name}
          def={defNamed(defs, name)}
          value={properties[name]}
          onCommit={(next) => {
            setAdding((picked) => picked.filter((each) => each !== name));

            if (next !== null || isHeld(name)) {
              onWrite(propertyOp(properties, name, next));
            }
          }}
        />
      ))}
      <AddProperty
        defs={defs}
        held={names}
        onPick={(name, made) => {
          if (made !== null) {
            onMake(made);
          }

          setAdding((picked) => [...picked, name]);
        }}
      />
    </div>
  );
};
