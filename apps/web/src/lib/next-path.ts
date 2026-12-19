import { z } from "zod";

import { WORKSPACE_PAGE_PATH, SIGN_IN_PATH } from "@repo/contract/workspace-page";

import { oauthQueryOf } from "#/lib/oauth-query.ts";

const SIGNED_IN_HOME = WORKSPACE_PAGE_PATH;

const RESOLUTION_BASE = "http://internal.invalid";

export const internalNextPath = (value: string | undefined) => {
  if (value === undefined || !value.startsWith("/")) {
    return null;
  }

  if (value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }

  let resolved: URL;

  try {
    resolved = new URL(value, RESOLUTION_BASE);
  } catch {
    return null;
  }

  if (resolved.origin !== RESOLUTION_BASE) {
    return null;
  }

  if (resolved.pathname.startsWith("//")) {
    return null;
  }

  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
};

const wayBackSchema = z
  .string()
  .transform((value) => internalNextPath(value) ?? undefined)
  .optional();

const authPageSearchSchema = z.object({
  // oxlint-disable-next-line promise/valid-params -- zod's catch, not a promise's: it takes the fallback positionally and undefined IS the fallback
  next: z.catch(wayBackSchema, undefined),
});

export type AuthReturn =
  | { readonly kind: "next"; readonly next: string | undefined }
  | { readonly kind: "connect"; readonly oauthQuery: string };

export const authPageReturn = (search: Record<string, string | string[] | undefined>) => {
  const oauthQuery = oauthQueryOf(search);

  return (
    oauthQuery === null
      ? { kind: "next", next: authPageSearchSchema.parse(search).next }
      : { kind: "connect", oauthQuery }
  ) satisfies AuthReturn;
};

export const signedInLanding = (back: AuthReturn) =>
  (back.kind === "next" ? internalNextPath(back.next) : null) ?? SIGNED_IN_HOME;

export const authPageHref = (pathname: string, back: AuthReturn) => {
  if (back.kind === "connect") {
    return `${pathname}?${back.oauthQuery}`;
  }

  return back.next === undefined
    ? pathname
    : `${pathname}?${new URLSearchParams({ next: back.next }).toString()}`;
};

export const signInHref = (here: Pick<URL, "pathname" | "search">) =>
  `${SIGN_IN_PATH}?${new URLSearchParams({ next: `${here.pathname}${here.search}` }).toString()}`;
