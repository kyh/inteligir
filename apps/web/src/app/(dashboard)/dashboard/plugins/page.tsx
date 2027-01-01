import type { Metadata } from "next";
import { PLUGINS_PATH } from "@repo/contract/paths";

import { Plugins } from "../_components/plugins.tsx";
import { DashboardPage } from "../_components/dashboard-page.tsx";

export const metadata: Metadata = { title: "Plugins" };

const Page = () => (
  <DashboardPage
    title="Plugins"
    description="What brings things into your vault. A page you save becomes a note in its Bookmarks folder, with its text and images."
    path={PLUGINS_PATH}
  >
    <Plugins />
  </DashboardPage>
);

export default Page;
