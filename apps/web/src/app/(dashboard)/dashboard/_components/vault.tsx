"use client";

import type { VaultStatus } from "@repo/contract/vault/vault-schema";

import { ChooseVaultSection } from "./choose-vault-section.tsx";
import { ObsidianSignInSection } from "./obsidian-sign-in-section.tsx";
import { RemoveSection } from "./remove-section.tsx";
import { SyncSection } from "./sync-section.tsx";
import { WithVault } from "./with-vault.tsx";

const SetUp = ({ signedIn }: Pick<VaultStatus, "signedIn">) =>
  signedIn ? <ChooseVaultSection /> : <ObsidianSignInSection />;

export const Vault = () => (
  <WithVault otherwise={SetUp}>
    {({ status, vaultName }) => (
      <>
        <SyncSection status={status} vaultName={vaultName} />
        <RemoveSection />
      </>
    )}
  </WithVault>
);
