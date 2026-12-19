"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check as CheckIcon } from "@untitledui/icons";

import { fieldClasses } from "@repo/ui/components/input";
import { cn } from "@repo/ui/lib/cn";
import { Elevated } from "@repo/ui/lib/elevated";
import { motionProps } from "@repo/ui/lib/motion-style";
import { radius } from "@repo/ui/lib/radius";

interface ComboboxOption {
  readonly value: string;
  readonly label: string;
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
          {(choice: ComboboxOption) => (
            <Combobox.Item key={choice.value} value={choice} className={ROW_CLASSES}>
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

export { ComboboxSelect };
