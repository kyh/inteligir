"use client";

import { useId } from "react";
import { Button } from "@repo/ui/components/button";
import { Field, FieldDescription, FieldLabel } from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import { toast } from "@repo/ui/components/sonner";

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    toast.error("Couldn't copy. Select the text instead.");
  }
};

interface CopyFieldProps {
  description?: React.ReactNode;
  label: string;
  value: string;
}

/** Something to paste elsewhere, whole. */
export const CopyField = ({ description, label, value }: CopyFieldProps) => {
  const id = useId();

  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={id}
          readOnly
          value={value}
          className="font-mono text-sm"
          onFocus={(event) => {
            event.target.select();
          }}
        />
        <Button
          variant="outline"
          aria-label={`Copy: ${label}`}
          onClick={() => {
            void copy(value);
          }}
        >
          Copy
        </Button>
      </div>
      {description === undefined ? null : <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
};
