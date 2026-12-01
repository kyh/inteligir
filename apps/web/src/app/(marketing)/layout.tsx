import type { Metadata } from "next";

import { JsonLd } from "#/components/json-ld.tsx";
import { SiteHeader } from "#/components/site-header.tsx";
import { SiteProviders } from "#/components/site-providers.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { siteGraph } from "#/lib/structured-data.ts";

import "#/styles/globals.css";

export const metadata: Metadata = {
  appleWebApp: { capable: false, title: siteConfig.shortName },
  manifest: "/favicon/site.webmanifest",
};

const SiteLayout = ({ children }: LayoutProps<"/">) => (
  <SiteProviders>
    <JsonLd graph={siteGraph()} />
    <SiteHeader />
    {children}
  </SiteProviders>
);

export default SiteLayout;
