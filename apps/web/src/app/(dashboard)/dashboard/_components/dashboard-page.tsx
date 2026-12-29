import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@repo/contract/paths";

import { getSession } from "#/lib/auth-server.ts";
import { HydrateClient, orpc, prefetch } from "#/orpc/server.tsx";
import { Waiting } from "./waiting.tsx";

interface DashboardPageProps {
  children: React.ReactNode;
  description: string;
  path: string;
  title: string;
}

const ForOwner = async ({ children, path }: Pick<DashboardPageProps, "children" | "path">) => {
  if ((await getSession()) === null) {
    return redirect(`${LOGIN_PATH}?nextPath=${path}`);
  }

  prefetch(orpc.vault.overview.queryOptions());
  prefetch(orpc.connections.overview.queryOptions());

  return <HydrateClient>{children}</HydrateClient>;
};

/** A page of the dashboard: its title, then what only the signed-in owner sees. */
export const DashboardPage = ({ children, description, path, title }: DashboardPageProps) => (
  <div className="mx-auto flex w-full max-w-xl flex-col gap-10 px-6 pt-6 pb-16 md:pt-10">
    <header className="space-y-2">
      <h1 className="text-display text-strong">{title}</h1>
      <p className="text-muted-foreground text-pretty">{description}</p>
    </header>
    <Suspense fallback={<Waiting>Opening</Waiting>}>
      <ForOwner path={path}>{children}</ForOwner>
    </Suspense>
  </div>
);
