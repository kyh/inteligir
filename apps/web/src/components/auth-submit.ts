import { useState } from "react";

import { useHydrated } from "#/lib/use-hydrated.ts";

export const fieldValue = (form: FormData, name: string) => {
  const value = form.get(name);

  return value === null || value instanceof File ? "" : value;
};

/** Does what the form asks. Answers null once done, or why it was refused. */
type AuthSubmit = (form: FormData) => Promise<string | null>;

type SubmitState =
  | { readonly kind: "idle" | "pending" | "done" }
  | { readonly kind: "refused"; readonly message: string };

const settled = async (submit: AuthSubmit, form: FormData) => {
  try {
    const message = await submit(form);

    return (
      message === null ? { kind: "done" } : { kind: "refused", message }
    ) satisfies SubmitState;
  } catch {
    return {
      kind: "refused",
      message: "The site couldn't be reached. Check your connection.",
    } satisfies SubmitState;
  }
};

export const useAuthSubmit = (submit: AuthSubmit) => {
  const [state, setState] = useState<SubmitState>({ kind: "idle" });
  const hydrated = useHydrated();

  const settle = async (form: FormData) => {
    setState({ kind: "pending" });
    setState(await settled(submit, form));
  };

  return {
    // Once done, the page is on its way to the next one.
    busy: state.kind === "pending" || state.kind === "done",
    error: state.kind === "refused" ? state.message : null,
    onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      void settle(new FormData(event.currentTarget, event.nativeEvent.submitter));
    },
    ready: hydrated,
  };
};
