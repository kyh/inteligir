"use client";

import { useId } from "react";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@repo/ui/components/ui/field";
import { Input } from "@repo/ui/components/ui/input";

import { useFieldContext } from "#/lib/form-context.ts";
import { toFieldErrors } from "./field-errors.ts";

type TextFieldProps = {
  label: string;
  description?: string;
  /** e.g. "sr-only" to keep the label for assistive tech but hide it visually. */
  labelClassName?: string;
  /** Rendered before the input in a flex row — for prefixes like "dashboard/". */
  startAdornment?: React.ReactNode;
  className?: string;
  inputClassName?: string;
  errorClassName?: string;
} & Omit<
  React.ComponentProps<typeof Input>,
  "id" | "name" | "value" | "onChange" | "onBlur" | "className"
>;

export const TextField = ({
  label,
  description,
  labelClassName,
  startAdornment,
  className,
  inputClassName,
  errorClassName,
  ...inputProps
}: TextFieldProps) => {
  const id = useId();
  const field = useFieldContext<string>();
  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid;

  const input = (
    <Input
      id={id}
      name={field.name}
      value={field.state.value}
      onBlur={field.handleBlur}
      onChange={(event) => {
        field.handleChange(event.target.value);
      }}
      aria-invalid={isInvalid}
      className={inputClassName}
      {...inputProps}
    />
  );

  return (
    <Field data-invalid={isInvalid} className={className}>
      <FieldLabel htmlFor={id} className={labelClassName}>
        {label}
      </FieldLabel>
      <FieldContent>
        {startAdornment !== undefined && startAdornment !== null ? (
          <div className="flex">
            {startAdornment}
            {input}
          </div>
        ) : (
          input
        )}
      </FieldContent>
      {description !== undefined && description !== "" ? (
        <FieldDescription>{description}</FieldDescription>
      ) : null}
      {isInvalid ? (
        <FieldError className={errorClassName} errors={toFieldErrors(field.state.meta.errors)} />
      ) : null}
    </Field>
  );
};
