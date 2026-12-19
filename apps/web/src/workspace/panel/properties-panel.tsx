import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";
import type { PropertyValue } from "@repo/contract/workspace/workspace-item";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Input } from "@repo/ui/components/input";
import { RadioGroup, RadioGroupItem } from "@repo/ui/components/radio-group";
import { isImeComposing } from "@repo/ui/lib/ime";
import { Plus as PlusIcon } from "@untitledui/icons";
import { useRef, useState } from "react";
import type { ComponentProps, KeyboardEvent } from "react";

import { nameRefusal, propertyOp, rowsOf } from "./item-properties.ts";
import type { Properties, TypedProperty } from "./item-properties.ts";
import {
  CheckboxField,
  HELD,
  LineField,
  TagsField,
  TextField,
  UnsupportedField,
} from "./property-fields.tsx";
import type { PropertyKind } from "./property-fields.tsx";

const Field = ({
  prop,
  onCommit,
}: {
  prop: TypedProperty;
  onCommit: (value: PropertyValue) => void;
}) => {
  switch (prop.type) {
    case "checkbox": {
      return <CheckboxField label={prop.key} value={prop.value} onCommit={onCommit} />;
    }

    case "tags": {
      return <TagsField label={prop.key} value={prop.value} onCommit={onCommit} />;
    }

    case "unsupported": {
      return <UnsupportedField raw={prop.raw} />;
    }

    case "number": {
      return <LineField label={prop.key} type="number" value={prop.value} onCommit={onCommit} />;
    }

    case "date": {
      return <LineField label={prop.key} type="date" value={prop.value} onCommit={onCommit} />;
    }

    case "text": {
      return <TextField label={prop.key} value={prop.value} onCommit={onCommit} />;
    }

    default: {
      const exhaustive: never = prop;

      return exhaustive;
    }
  }
};

const PropertyRow = ({
  prop,
  onCommit,
  onRemove,
}: {
  prop: TypedProperty;
  onCommit: (value: PropertyValue) => void;
  onRemove: () => void;
}) => (
  <div className="group grid grid-cols-[6rem_1fr] items-start gap-3">
    <span className="truncate pt-1.5 text-caption text-muted-foreground" title={prop.key}>
      {prop.key}
    </span>
    <div className="flex items-start gap-1">
      <div className="min-w-0 flex-1">
        <Field prop={prop} onCommit={onCommit} />
      </div>
      <button
        type="button"
        aria-label={`Remove ${prop.key}`}
        onClick={onRemove}
        className="mt-1 rounded-[4px] px-1 text-body text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
      >
        Remove
      </button>
    </div>
  </div>
);

const KINDS = [
  { kind: "text", label: "Text" },
  { kind: "number", label: "Number" },
  { kind: "checkbox", label: "Checkbox" },
  { kind: "date", label: "Date" },
  { kind: "tags", label: "List" },
] as const satisfies readonly { kind: PropertyKind; label: string }[];

const VALUE_INPUT = {
  date: { required: true, type: "date" },
  number: { placeholder: "Value", required: true, step: "any", type: "number" },
  tags: { placeholder: "One, two" },
  text: { placeholder: "Value" },
} satisfies Record<Exclude<PropertyKind, "checkbox">, ComponentProps<"input">>;

const ADD_INPUT_CLASS = "h-7 px-1.5 text-body";

const AddForm = ({
  refuse,
  onAdd,
  onCancel,
}: {
  refuse: (name: string) => string | null;
  onAdd: (name: string, value: PropertyValue) => void;
  onCancel: () => void;
}) => {
  const [kind, setKind] = useState<PropertyKind>("text");
  const [refusal, setRefusal] = useState<string | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const valueInput = useRef<HTMLInputElement>(null);

  const cancelOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && !isImeComposing(event)) {
      onCancel();
    }
  };

  return (
    <form
      className="flex flex-col gap-1.5 py-1"
      onSubmit={(event) => {
        event.preventDefault();
        const name = nameInput.current?.value.trim() ?? "";
        const value = valueInput.current === null ? null : HELD[kind](valueInput.current);

        if (name === "" || value === null) {
          return;
        }

        const refused = refuse(name);
        setRefusal(refused);

        if (refused === null) {
          onAdd(name, value);
        }
      }}
    >
      <RadioGroup<PropertyKind>
        aria-label="Type"
        value={kind}
        onValueChange={setKind}
        className="flex w-full"
      >
        {KINDS.map((option) => (
          <RadioGroupItem
            key={option.kind}
            value={option.kind}
            className="flex-1 justify-center px-1.5"
          >
            {option.label}
          </RadioGroupItem>
        ))}
      </RadioGroup>
      <div className="grid grid-cols-[6rem_1fr] items-center gap-3">
        <Input
          ref={nameInput}
          autoFocus
          required
          maxLength={ITEM_FIELD_CAPS.line}
          onChange={() => {
            setRefusal(null);
          }}
          onKeyDown={cancelOnEscape}
          placeholder="Property"
          aria-label="Name"
          aria-invalid={refusal !== null || undefined}
          spellCheck={false}
          className={ADD_INPUT_CLASS}
        />
        {kind === "checkbox" ? (
          <div className="flex h-7 items-center px-1.5">
            <Checkbox inputRef={valueInput} aria-label="Value" />
          </div>
        ) : (
          <Input
            key={kind}
            ref={valueInput}
            onKeyDown={cancelOnEscape}
            aria-label="Value"
            spellCheck={false}
            className={ADD_INPUT_CLASS}
            {...VALUE_INPUT[kind]}
          />
        )}
      </div>
      {refusal === null ? null : (
        <p role="alert" className="m-0 text-body text-destructive">
          {refusal}
        </p>
      )}
      <div className="flex gap-1">
        <Button type="submit" variant="secondary">
          Add
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

export const PropertiesPanel = ({
  properties,
  onWrite,
}: {
  properties: Properties;
  onWrite: (op: PropertyOp) => void;
}) => {
  const [adding, setAdding] = useState(false);

  const write = (key: string, value?: PropertyValue) => {
    onWrite(propertyOp(properties, key, value));
  };

  return (
    <div className="flex flex-col gap-0.5">
      {rowsOf(properties).map((prop) => (
        <PropertyRow
          key={prop.key}
          prop={prop}
          onCommit={(value) => {
            write(prop.key, value);
          }}
          onRemove={() => {
            write(prop.key);
          }}
        />
      ))}
      {adding ? (
        <AddForm
          refuse={(name) => nameRefusal(properties, name)}
          onAdd={(name, value) => {
            write(name, value);
            setAdding(false);
          }}
          onCancel={() => {
            setAdding(false);
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setAdding(true);
          }}
          className="-mx-1.5 flex items-center gap-1.5 self-start rounded-[6px] px-1.5 py-1 text-body text-muted-foreground transition-colors duration-80 hover:bg-hover hover:text-foreground"
        >
          <PlusIcon className="size-3.5" />
          Add property
        </button>
      )}
    </div>
  );
};
