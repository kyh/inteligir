import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { VAULT_PAGE_PATH } from "@repo/contract/workspace-page";
import { vaultsOn } from "@repo/service/vault/vaults-on";

import { getSession } from "#/lib/auth-server.ts";
import { signInHref } from "#/lib/next-path.ts";
import { VaultRoot } from "#/vault/vault-root.tsx";

export const metadata: Metadata = { title: "Obsidian vault" };

const VaultEntry = async () => {
  if (!vaultsOn()) {
    notFound();
  }

  const session = await getSession();

  if (session === null) {
    redirect(signInHref({ pathname: VAULT_PAGE_PATH, search: "" }));
  }

  return <VaultRoot email={session.user.email} />;
};

const VaultPage = () => (
  <Suspense fallback={null}>
    <VaultEntry />
  </Suspense>
);

export default VaultPage;
