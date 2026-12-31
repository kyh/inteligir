import type { Metadata } from "next";
import { DASHBOARD_PATH, PRIVACY_PATH, TERMS_PATH } from "@repo/contract/paths";
import { HAS_ACCOUNTS } from "@repo/service/auth/sign-in-method";
import { Button } from "@repo/ui/components/ui/button";
import Link from "next/link";

import { siteConfig } from "#/lib/site-config.ts";
import { DeployButton } from "./_components/deploy-button.tsx";
import { HeroOrb } from "./_components/hero-orb.tsx";

export const metadata: Metadata = {
  alternates: { canonical: siteConfig.url },
};

const WHERE_IT_RUNS = HAS_ACCOUNTS
  ? "Use it here, or run it on your own Vercel account. A plugin keeps it in step with Obsidian."
  : "It runs on your own Vercel account, and a plugin keeps it in step with Obsidian.";

const Page = () => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-10 px-6 py-16">
    <div className="-my-12 size-48">
      <HeroOrb />
    </div>
    <div className="flex max-w-md flex-col items-center gap-6 text-center">
      <div className="space-y-2">
        <h1 className="text-display text-strong text-balance">{siteConfig.tagline}</h1>
        <p className="text-muted-foreground text-pretty">
          The agents you let in can read and edit your notes, and your bookmarks are saved into
          them. {WHERE_IT_RUNS}
        </p>
      </div>
      {HAS_ACCOUNTS ? (
        <>
          <div className="flex flex-wrap justify-center gap-2">
            <Button render={<Link href={DASHBOARD_PATH} />}>Get started</Button>
            <DeployButton variant="tertiary" />
          </div>
          <div className="text-caption text-muted-foreground flex gap-4">
            <Link href={PRIVACY_PATH}>Privacy</Link>
            <Link href={TERMS_PATH}>Terms</Link>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap justify-center gap-2">
          <DeployButton />
          <Button render={<Link href={DASHBOARD_PATH} />} variant="tertiary">
            Open your vault
          </Button>
        </div>
      )}
    </div>
  </main>
);

export default Page;
