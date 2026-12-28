import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@repo/ui/components/logo";

import { siteConfig } from "#/lib/site-config.ts";

export const metadata: Metadata = {
  title: "Sign in",
};

const Layout = (props: LayoutProps<"/">) => (
  <div className="relative container mx-auto grid min-h-dvh flex-col items-center justify-center px-6 lg:max-w-none lg:grid-cols-2 lg:px-0">
    <div className="relative hidden h-full flex-col bg-zinc-900 px-8 py-4 text-white md:py-10 lg:flex dark:border-r">
      <Link className="flex items-center text-subtitle text-strong gap-2" href="/">
        <Logo className="-mx-3" />
        {siteConfig.name}
      </Link>
      <p className="mt-auto max-w-md text-title text-balance">{siteConfig.description}</p>
    </div>
    <div className="lg:p-8">
      <Link
        className="mb-8 flex items-center justify-center text-subtitle text-strong gap-2 lg:hidden"
        href="/"
      >
        <Logo className="-mx-3" />
        {siteConfig.name}
      </Link>
      {props.children}
    </div>
  </div>
);

export default Layout;
