import type { Metadata } from "next";

import { siteConfig } from "#/lib/site-config.ts";
import { DeployButton } from "./_components/deploy-button.tsx";
import { HeroOrb } from "./_components/hero-orb.tsx";
import { SiteHeader } from "./_components/site-header.tsx";

export const metadata: Metadata = {
  alternates: { canonical: siteConfig.url },
};

const Page = () => (
  <>
    <SiteHeader />
    <main className="flex min-h-dvh w-full flex-col">
      <h1 className="sr-only">{siteConfig.name}</h1>
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="size-48">
          <HeroOrb />
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 px-6 pb-10">
        <DeployButton />
        <p className="text-muted-foreground text-caption text-center">{siteConfig.description}</p>
      </div>
    </main>
  </>
);

export default Page;
