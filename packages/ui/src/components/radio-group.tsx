"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

import { cn } from "@repo/ui/lib/cn";

const RadioGroup = <Value,>({ className, ...props }: RadioGroupPrimitive.Props<Value>) => (
  <RadioGroupPrimitive
    data-slot="radio-group"
    className={cn("inline-flex h-9 items-center gap-0.5 rounded-[10px] bg-hover p-0.5", className)}
    {...props}
  />
);

const RadioGroupItem = <Value,>({ className, ...props }: Radio.Root.Props<Value>) => (
  <Radio.Root
    data-slot="radio-group-item"
    className={cn(
      "inline-flex h-8 cursor-pointer items-center rounded-lg px-3 text-body whitespace-nowrap text-muted-foreground outline-none select-none",
      "transition-[background-color,color,box-shadow] duration-80 hover:text-foreground",
      "focus-visible:ring-1 focus-visible:ring-focus-ring",
      "data-checked:bg-surface-3 data-checked:text-foreground data-checked:shadow-surface-2",
      "data-disabled:pointer-events-none data-disabled:opacity-50",
      className,
    )}
    {...props}
  />
);

export { RadioGroup, RadioGroupItem };
