import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SIGN_IN_PATH } from "@repo/contract/paths";

import { getSession } from "#/lib/auth-server.ts";
import { VaultRoot } from "#/vault/vault-root.tsx";

const VaultEntry = async () => {
  if ((await getSession()) === null) {
    redirect(SIGN_IN_PATH);
  }

  return <VaultRoot />;
};

const VaultPage = () => (
  <Suspense fallback={null}>
    <VaultEntry />
  </Suspense>
);

export default VaultPage;
