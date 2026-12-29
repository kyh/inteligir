import type { Route } from "next";
import Link from "next/link";
import { Logo } from "@repo/ui/components/logo";

import { siteConfig } from "#/lib/site-config.ts";

/** The site's mark and name, as a way back to where it starts. */
export const Brand = ({ href }: { href: Route }) => (
  <Link className="text-strong flex h-9 w-fit items-center gap-2 px-2" href={href}>
    <Logo className="bg-foreground text-background size-5 rounded-md" />
    {siteConfig.name}
  </Link>
);
