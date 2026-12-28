"use client";

import { DASHBOARD_PATH, LOGIN_PATH } from "@repo/contract/paths";
import { Logo } from "@repo/ui/components/logo";
import { toast } from "@repo/ui/components/sonner";
import { useMutation } from "@tanstack/react-query";
import { LogOutIcon, VaultIcon } from "lucide-react";

import { NavLink } from "#/components/nav.tsx";
import { authClient } from "#/lib/auth-client.ts";
import { authFailureOf } from "#/lib/auth-failure.ts";
import { siteConfig } from "#/lib/site-config.ts";

const PAGES = [{ exact: true, href: DASHBOARD_PATH, icon: VaultIcon, label: "Vault" }];

const ITEM_CLASS_NAME =
  "group text-muted-foreground hover:text-foreground data-[state=active]:text-foreground flex flex-col items-center gap-1 p-2 text-xs transition";

const ICON_CLASS_NAME =
  "group-hover:bg-secondary group-data-[state=active]:bg-secondary flex size-9 items-center justify-center rounded-lg transition";

const SignOut = () => {
  const signOut = useMutation({
    mutationFn: async () => await authClient.signOut(),
    networkMode: "always",
    onError: (error) => {
      toast.error(authFailureOf(error).message);
    },
    onSuccess: () => {
      window.location.assign(LOGIN_PATH);
    },
  });

  return (
    <button
      type="button"
      className={`${ITEM_CLASS_NAME} mt-auto cursor-pointer`}
      disabled={signOut.isPending}
      onClick={() => {
        signOut.mutate();
      }}
    >
      <span className={ICON_CLASS_NAME}>
        <LogOutIcon className="size-4" />
      </span>
      <span className="whitespace-nowrap">Sign out</span>
    </button>
  );
};

export const Sidebar = () => (
  <nav className="sticky top-0 flex h-dvh w-[80px] flex-col items-center overflow-x-hidden overflow-y-auto px-4 py-[26px]">
    <div className="flex justify-center pb-2">
      <NavLink href={DASHBOARD_PATH}>
        <Logo className="bg-muted text-primary size-10 rounded-lg" />
        <span className="sr-only">{siteConfig.name}</span>
      </NavLink>
    </div>
    {PAGES.map((page) => (
      <NavLink key={page.label} href={page.href} exact={page.exact} className={ITEM_CLASS_NAME}>
        <span className={ICON_CLASS_NAME}>
          <page.icon className="size-4" />
        </span>
        <span>{page.label}</span>
      </NavLink>
    ))}
    <SignOut />
  </nav>
);
