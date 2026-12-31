"use client";

import { Button } from "@repo/ui/components/ui/button";

import { siteConfig } from "#/lib/site-config.ts";

const VercelIcon = () => (
  <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2 24 22H0z" />
  </svg>
);

export const DeployButton = ({ variant }: Pick<React.ComponentProps<typeof Button>, "variant">) => (
  <Button asChild leadingIcon={VercelIcon} variant={variant}>
    <a href={siteConfig.deployUrl}>Deploy to Vercel</a>
  </Button>
);
