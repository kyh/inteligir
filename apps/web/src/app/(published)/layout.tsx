import type { Metadata } from "next";
import { connection } from "next/server";

import "#/styles/globals.css";

export const instant = false;

// A published link is secret: search engines never list it.
export const metadata: Metadata = { robots: { follow: false, index: false } };

const PublishedLayout = async ({ children }: LayoutProps<"/">) => {
  await connection();

  return await children;
};

export default PublishedLayout;
