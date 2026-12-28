"use client";

import { useId } from "react";
import { Field, FieldContent, FieldError, FieldLabel } from "@repo/ui/components/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { cn } from "cn";

import { useFieldContext } from "#/lib/form-context.ts";
import { toFieldErrors } from "./field-errors.ts";

interface SelectFieldProps {
  label: string;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  labelClassName?: string;
  className?: string;
  itemClassName?: string;
}

/** Select has no native blur event; changing its value also marks the field touched. */
export const SelectField = ({
  label,
  options,
  placeholder,
  labelClassName,
  className,
  itemClassName,
}: SelectFieldProps) => {
  const id = useId();
  const field = useFieldContext<string>();
  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  return (
    <Field data-invalid={isInvalid} className={cn("gap-1", className)}>
      <FieldLabel htmlFor={id} className={labelClassName}>
        {label}
      </FieldLabel>
      <FieldContent>
        <Select
          value={field.state.value}
          onValueChange={(value) => {
            if (value === null) {
              return;
            }

            field.handleChange(value);
            field.handleBlur();
          }}
        >
          <SelectTrigger id={id} aria-invalid={isInvalid}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value} className={itemClassName}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldContent>
      {isInvalid ? <FieldError errors={toFieldErrors(field.state.meta.errors)} /> : null}
    </Field>
  );
};
