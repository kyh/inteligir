"use client";

import { createFormHook } from "@tanstack/react-form";

import { fieldContext, formContext } from "#/lib/form-context.ts";
import { SelectField } from "#/components/form/select-field.tsx";
import { SubmitButton } from "#/components/form/submit-button.tsx";
import { TextField } from "#/components/form/text-field.tsx";

/** Bound fields own labels, validation state and errors. See TanStack Form composition. */
export const { useAppForm } = createFormHook({
  fieldComponents: {
    SelectField,
    TextField,
  },
  fieldContext,
  formComponents: {
    SubmitButton,
  },
  formContext,
});
