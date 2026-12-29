import { DASHBOARD_PATH } from "@repo/contract/paths";
import type { VaultOverview } from "@repo/contract/vault/vault-schema";
import { Button } from "@repo/ui/components/ui/button";
import Link from "next/link";

import { Panel, Row } from "#/components/panel.tsx";

/** Points to the Vault page until a device has synced. */
export const NoDevice = ({ keys }: Pick<VaultOverview, "keys">) =>
  keys.some(({ kind, usedAt }) => kind === "sync" && usedAt !== null) ? null : (
    <Panel>
      <Row
        label="Obsidian isn’t connected"
        hint="Connect a device so agents can see your notes, and what they change reaches you."
        action={
          <Button render={<Link href={DASHBOARD_PATH} />} size="compact" variant="tertiary">
            Connect a device
          </Button>
        }
      />
    </Panel>
  );
