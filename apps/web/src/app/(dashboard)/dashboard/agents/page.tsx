import type { Metadata } from "next";
import { AGENTS_PATH } from "@repo/contract/paths";

import { Agents } from "../_components/agents.tsx";
import { DashboardPage } from "../_components/dashboard-page.tsx";

export const metadata: Metadata = { title: "Agents" };

const Page = () => (
  <DashboardPage
    title="Agents"
    description="Let Claude and other agents search, read and edit your notes."
    path={AGENTS_PATH}
  >
    <Agents />
  </DashboardPage>
);

export default Page;
