import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DASHBOARD_PATH, LOGIN_PATH } from "@repo/contract/paths";

import { PageHeader } from "#/components/header.tsx";
import { getSession } from "#/lib/auth-server.ts";
import { HydrateClient, orpc, prefetch } from "#/orpc/server.tsx";
import { VaultSections } from "./_components/vault-sections.tsx";
import { Waiting } from "./_components/waiting.tsx";

const Vault = async () => {
  if ((await getSession()) === null) {
    return redirect(`${LOGIN_PATH}?nextPath=${DASHBOARD_PATH}`);
  }

  prefetch(orpc.vault.overview.queryOptions());
  prefetch(orpc.connections.overview.queryOptions());

  return (
    <HydrateClient>
      <VaultSections />
    </HydrateClient>
  );
};

const Page = () => (
  <main className="flex min-w-0 flex-1 flex-col px-5 pb-10">
    <PageHeader>Vault</PageHeader>
    <Suspense fallback={<Waiting>Opening</Waiting>}>
      <Vault />
    </Suspense>
  </main>
);

export default Page;
