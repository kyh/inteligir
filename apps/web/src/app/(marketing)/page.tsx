import type { Metadata } from "next";

import { siteConfig } from "#/lib/site-config.ts";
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
        <a
          href={siteConfig.deployUrl}
          className="bg-primary text-primary-foreground focus-visible:ring-ring focus-visible:ring-offset-background inline-flex items-center gap-2 rounded-full px-6 py-3 shadow-lg transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2 24 22H0z" />
          </svg>
          Deploy to Vercel
        </a>
        <p className="text-muted-foreground text-center text-xs">{siteConfig.description}</p>
      </div>
    </main>
  </>
);

export default Page;
