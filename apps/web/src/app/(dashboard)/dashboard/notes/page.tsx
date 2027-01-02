import type { Metadata } from "next";
import { NOTES_PATH } from "@repo/contract/paths";

import { orpc, prefetch } from "#/orpc/server.tsx";
import { DashboardPage } from "../_components/dashboard-page.tsx";
import { Notes } from "../_components/notes.tsx";

export const metadata: Metadata = { title: "Notes" };

const Page = () => (
  <DashboardPage
    title="Notes"
    description="The notes in your vault, to read and edit from any browser. Changes reach Obsidian on your devices."
    path={NOTES_PATH}
    prepare={() => {
      prefetch(orpc.vault.notes.recent.queryOptions());
    }}
  >
    <Notes />
  </DashboardPage>
);

export default Page;
