import { PlateElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";

import { FormulaEditForm } from "@repo/editor/formulas/formula-edit";
import { entryTextOf } from "@repo/editor/formulas/formula-entry";
import { pillOf } from "@repo/editor/headless/formulas/pill-nodes";
import { stringProp } from "@repo/editor/headless/node-props";
import { useEditPopover } from "@repo/editor/nodes/edit-popover";

export const FormulaPillElement = (props: PlateElementProps) => {
  const { open, setOpen } = useEditPopover();

  return (
    <PlateElement {...props} as="span" className="relative inline-block">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          contentEditable={false}
          draggable={false}
          title={entryTextOf(pillOf(props.element))}
          className="cursor-pointer rounded-sm bg-accent px-1 text-accent-foreground tabular-nums"
        >
          {stringProp(props.element, "display")}
        </PopoverTrigger>
        <PopoverContent initialFocus side="bottom" align="start" className="w-auto p-1">
          <FormulaEditForm
            element={props.element}
            onDone={() => {
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {props.children}
    </PlateElement>
  );
};
