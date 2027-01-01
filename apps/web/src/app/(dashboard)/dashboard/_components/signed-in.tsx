import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@repo/contract/paths";

import { getSession } from "#/lib/auth-server.ts";
import { HydrateClient, orpc, prefetch } from "#/orpc/server.tsx";

export interface SignedInProps {
  children: React.ReactNode;
  path: string;
  /** Starts the reads this page's own components wait for. */
  prepare?: () => void;
}

/** What only somebody signed in sees, with the reads behind it started. */
export const SignedIn = async ({ children, path, prepare }: SignedInProps) => {
  if ((await getSession()) === null) {
    return redirect(`${LOGIN_PATH}?${new URLSearchParams({ nextPath: path }).toString()}`);
  }

  prefetch(orpc.vault.overview.queryOptions());
  prefetch(orpc.connections.overview.queryOptions());
  prepare?.();

  return <HydrateClient>{children}</HydrateClient>;
};
