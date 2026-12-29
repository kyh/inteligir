import type { Metadata } from "next";
import { BOOKMARKS_PATH } from "@repo/contract/paths";

import { Bookmarks } from "../_components/bookmarks.tsx";
import { DashboardPage } from "../_components/dashboard-page.tsx";

export const metadata: Metadata = { title: "Bookmarks" };

const Page = () => (
  <DashboardPage
    title="Bookmarks"
    description="A page you save becomes a note in your vault's Bookmarks folder, with its text and images."
    path={BOOKMARKS_PATH}
  >
    <Bookmarks />
  </DashboardPage>
);

export default Page;
