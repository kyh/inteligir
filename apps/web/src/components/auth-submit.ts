import { useState } from "react";

import { siteConfig } from "#/lib/site-config.ts";
import { useHydrated } from "#/lib/use-hydrated.ts";

export const fieldValue = (form: FormData, name: string) => {
  const value = form.get(name);

  return value === null || value instanceof File ? "" : value;
};

export const CONNECTION_FAILED = `Couldn't reach ${siteConfig.name} — check your connection.`;

type AuthSubmit = (form: FormData) => Promise<string | null>;

type SubmitState =
  | { readonly kind: "idle" | "pending" | "done" }
  | { readonly kind: "refused"; readonly message: string };

export const settleAuthSubmit = async (submit: AuthSubmit, form: FormData) => {
  try {
    const message = await submit(form);

    return (
      message === null ? { kind: "done" } : { kind: "refused", message }
    ) satisfies SubmitState;
  } catch {
    return { kind: "refused", message: CONNECTION_FAILED } satisfies SubmitState;
  }
};

export const submitView = (state: SubmitState) => ({
  busy: state.kind === "pending" || state.kind === "done",
  done: state.kind === "done",
  error: state.kind === "refused" ? state.message : null,
});

export const useAuthSubmit = (submit: AuthSubmit) => {
  const [state, setState] = useState<SubmitState>({ kind: "idle" });
  const hydrated = useHydrated();

  const settle = async (form: FormData) => {
    setState({ kind: "pending" });
    setState(await settleAuthSubmit(submit, form));
  };

  const onSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void settle(new FormData(event.currentTarget, event.nativeEvent.submitter));
  };

  return { ...submitView(state), onSubmit, ready: hydrated };
};

export const leaveForm = (href: string) => {
  window.location.replace(href);
};
