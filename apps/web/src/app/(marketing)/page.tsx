import type { Metadata } from "next";
import { DASHBOARD_PATH } from "@repo/contract/paths";
import { Button } from "@repo/ui/components/ui/button";
import Link from "next/link";

import { siteConfig } from "#/lib/site-config.ts";
import { DeployButton } from "./_components/deploy-button.tsx";
import { HeroOrb } from "./_components/hero-orb.tsx";
import { SiteHeader } from "./_components/site-header.tsx";

export const metadata: Metadata = {
  alternates: { canonical: siteConfig.url },
};

const Page = () => (
  <div className="flex min-h-dvh flex-col p-2">
    <SiteHeader />
    <main className="bg-surface-2 shadow-surface-2 mt-2 flex flex-1 flex-col items-center justify-center gap-10 rounded-xl px-6 py-16">
      <div className="size-48">
        <HeroOrb />
      </div>
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <div className="space-y-2">
          <h1 className="text-display text-strong text-balance">{siteConfig.tagline}</h1>
          <p className="text-muted-foreground text-pretty">
            Any agent can read and edit your notes, and your bookmarks are saved into them. It runs
            on your own Vercel account and needs Obsidian Sync.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <DeployButton />
          <Button render={<Link href={DASHBOARD_PATH} />} variant="tertiary">
            Open your vault
          </Button>
        </div>
      </div>
    </main>
  </div>
);

export default Page;
