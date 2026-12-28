"use client";

import { Button } from "@repo/ui/components/ui/button";
import { typeClass } from "@repo/ui/lib/type-scale";
import { cn } from "cn";

import { siteConfig } from "#/lib/site-config.ts";

const VercelIcon = () => (
  <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2 24 22H0z" />
  </svg>
);

export const DeployButton = () => (
  <Button
    asChild
    className={cn("h-12 rounded-full px-6 shadow-lg", typeClass("title"))}
    leadingIcon={VercelIcon}
  >
    <a href={siteConfig.deployUrl}>Deploy to Vercel</a>
  </Button>
);
