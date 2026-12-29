"use client";

import { Button } from "@repo/ui/components/ui/button";

import { useFormContext } from "#/lib/form-context.ts";

/** Requires a surrounding <form.AppForm>. `loading` adds what the submit started, such as a mutation. */
export const SubmitButton = ({
  children,
  loading = false,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "type">) => {
  const form = useFormContext();

  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(isSubmitting) => (
        <Button type="submit" loading={isSubmitting || loading} {...props}>
          {children}
        </Button>
      )}
    </form.Subscribe>
  );
};
