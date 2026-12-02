"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check as CheckIcon, Plus as PlusIcon, XClose as XIcon } from "@untitledui/icons";
import { useState } from "react";
import type { KeyboardEvent } from "react";

import { fieldClasses } from "@repo/ui/components/input";
import { cn } from "@repo/ui/lib/cn";
import { Elevated } from "@repo/ui/lib/elevated";
import { motionProps } from "@repo/ui/lib/motion-style";
import { radius } from "@repo/ui/lib/radius";

interface ComboboxOption {
  readonly value: string;
  readonly label: string;
}

interface Choice extends ComboboxOption {
  readonly made?: boolean;
}

const ROW_CLASSES = cn(
  "relative flex h-9 shrink-0 cursor-pointer items-center gap-2 px-2 text-body outline-none select-none",
  radius.item,
  "text-muted-foreground transition-colors duration-80 data-[highlighted]:bg-hover data-[highlighted]:text-foreground",
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
);

const ChoiceList = ({ empty }: { empty: string }) => (
  <Combobox.Portal>
    <Combobox.Positioner className="z-50 outline-none" sideOffset={6}>
      <Combobox.Popup
        render={(popupProps) => (
          <Elevated {...motionProps(popupProps)} offset={2} shadowLevel={3} />
        )}
        className={cn(
          "flex max-h-[min(240px,var(--available-height))] w-[var(--anchor-width)] max-w-[var(--available-width)] flex-col overflow-y-auto overscroll-contain p-1 outline-none",
          radius.container,
        )}
      >
        <Combobox.Empty className="px-2 text-body text-muted-foreground not-empty:py-2">
          {empty}
        </Combobox.Empty>
        <Combobox.List className="flex flex-col gap-0.5 outline-none">
          {(choice: Choice) => (
            <Combobox.Item key={choice.value} value={choice} className={ROW_CLASSES}>
              {choice.made === true ? <PlusIcon aria-hidden /> : null}
              <span className="min-w-0 flex-1 truncate">{choice.label}</span>
              <Combobox.ItemIndicator className="flex">
                <CheckIcon aria-hidden />
              </Combobox.ItemIndicator>
            </Combobox.Item>
          )}
        </Combobox.List>
      </Combobox.Popup>
    </Combobox.Positioner>
  </Combobox.Portal>
);

interface ComboboxSelectProps {
  readonly options: readonly ComboboxOption[];
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly empty: string;
  readonly "aria-label": string;
  readonly id?: string | undefined;
}

const ComboboxSelect = ({
  options,
  value,
  onValueChange,
  empty,
  "aria-label": label,
  id,
}: ComboboxSelectProps) => (
  <Combobox.Root
    items={options}
    value={options.find((option) => option.value === value) ?? null}
    isItemEqualToValue={(item: ComboboxOption, held: ComboboxOption) => item.value === held.value}
    autoHighlight
    onValueChange={(next: ComboboxOption | null) => {
      if (next !== null) {
        onValueChange(next.value);
      }
    }}
  >
    <Combobox.Input
      id={id}
      aria-label={label}
      autoCorrect="off"
      spellCheck={false}
      className={cn(fieldClasses, "h-9")}
    />
    <ChoiceList empty={empty} />
  </Combobox.Root>
);

interface ComboboxChipsProps {
  readonly options: readonly ComboboxOption[];
  readonly values: readonly string[];
  readonly onValuesChange: (values: string[]) => void;
  readonly made: (typed: string) => ComboboxOption | null;
  readonly placeholder: string;
  readonly empty: string;
  readonly "aria-label": string;
  readonly id?: string | undefined;
}

const chosen = (options: readonly ComboboxOption[], values: readonly string[]) =>
  values.map(
    (value) => options.find((option) => option.value === value) ?? { label: value, value },
  );

const ComboboxChips = ({
  options,
  values,
  onValuesChange,
  made,
  placeholder,
  empty,
  "aria-label": label,
  id,
}: ComboboxChipsProps) => {
  const [typed, setTyped] = useState("");
  const [lit, setLit] = useState<Choice | undefined>();
  const fresh = made(typed);

  const choices: readonly Choice[] =
    fresh === null || options.some((option) => option.value === fresh.value)
      ? options
      : [...options, { ...fresh, made: true }];

  const add = (choice: ComboboxOption) => {
    if (!values.includes(choice.value)) {
      onValuesChange([...values, choice.value]);
    }

    setTyped("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === "Enter" || event.key === ",") && lit === undefined && fresh !== null) {
      event.preventDefault();
      add(fresh);
    }
  };

  return (
    <Combobox.Root
      items={choices}
      multiple
      autoHighlight
      value={chosen(options, values)}
      isItemEqualToValue={(item: ComboboxOption, held: ComboboxOption) => item.value === held.value}
      inputValue={typed}
      onInputValueChange={setTyped}
      onItemHighlighted={(choice: Choice | undefined) => {
        setLit(choice);
      }}
      onValueChange={(next: Choice[]) => {
        onValuesChange(next.map((choice) => choice.value));
        setTyped("");
      }}
    >
      <Combobox.InputGroup
        className={cn(
          fieldClasses,
          "flex min-h-9 cursor-text flex-wrap items-center gap-1 px-1.5 py-1 focus-within:border-foreground/40",
        )}
      >
        <Combobox.Chips className="contents">
          {chosen(options, values).map((choice) => (
            <Combobox.Chip
              key={choice.value}
              aria-label={choice.label}
              className={cn(
                "flex h-6 items-center gap-0.5 bg-hover pr-0.5 pl-2 text-body text-foreground outline-none focus-within:ring-2 focus-within:ring-focus-ring",
                radius.item,
              )}
            >
              {choice.label}
              <Combobox.ChipRemove
                aria-label={`Remove ${choice.label}`}
                className="flex size-5 items-center justify-center rounded-md text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
              >
                <XIcon aria-hidden />
              </Combobox.ChipRemove>
            </Combobox.Chip>
          ))}
          <Combobox.Input
            id={id}
            aria-label={label}
            autoCorrect="off"
            spellCheck={false}
            placeholder={values.length === 0 ? placeholder : ""}
            className="h-6 min-w-16 flex-1 bg-transparent px-1 text-body text-foreground outline-none placeholder:text-muted-foreground"
            onKeyDown={onKeyDown}
          />
        </Combobox.Chips>
      </Combobox.InputGroup>
      <ChoiceList empty={empty} />
    </Combobox.Root>
  );
};

export { ComboboxChips, ComboboxSelect };
