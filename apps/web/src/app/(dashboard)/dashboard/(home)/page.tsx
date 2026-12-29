import type { Metadata } from "next";
import { DASHBOARD_PATH } from "@repo/contract/paths";

import { DashboardPage } from "../_components/dashboard-page.tsx";
import { Vault } from "../_components/vault.tsx";

export const metadata: Metadata = { title: "Vault" };

const Page = () => (
  <DashboardPage
    title="Vault"
    description="This server keeps a copy of your Obsidian vault, for your agents to work in."
    path={DASHBOARD_PATH}
  >
    <Vault />
  </DashboardPage>
);

export default Page;
