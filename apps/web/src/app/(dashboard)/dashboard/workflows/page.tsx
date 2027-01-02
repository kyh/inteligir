import type { Metadata } from "next";
import { WORKFLOWS_PATH } from "@repo/contract/paths";

import { orpc, prefetch } from "#/orpc/server.tsx";
import { DashboardPage } from "../_components/dashboard-page.tsx";
import { Workflows } from "../_components/workflows.tsx";

export const metadata: Metadata = { title: "Workflows" };

const Page = () => (
  <DashboardPage
    title="Workflows"
    description="Say in your own words what to do with your notes when something comes in."
    path={WORKFLOWS_PATH}
    prepare={() => {
      prefetch(orpc.workflows.list.queryOptions());
    }}
  >
    <Workflows />
  </DashboardPage>
);

export default Page;
