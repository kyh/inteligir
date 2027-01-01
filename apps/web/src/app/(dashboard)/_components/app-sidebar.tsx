"use client";

import { Suspense } from "react";
import {
  AGENTS_PATH,
  BOOKMARKS_PATH,
  DASHBOARD_PATH,
  LOGIN_PATH,
  NOTES_PATH,
} from "@repo/contract/paths";
import { toast } from "@repo/ui/components/sonner";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@repo/ui/components/ui/sidebar";
import { useMutation } from "@tanstack/react-query";
import { Bookmark, File06, LogOut01, Stars02, Safe } from "@untitledui/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Brand } from "#/components/brand.tsx";
import { ThemeToggle } from "#/components/theme-toggle.tsx";
import { authClient } from "#/lib/auth-client.ts";
import { authFailureOf } from "#/lib/auth-failure.ts";

const PAGES = [
  { href: DASHBOARD_PATH, icon: Safe, label: "Vault" },
  { href: NOTES_PATH, icon: File06, label: "Notes" },
  { href: AGENTS_PATH, icon: Stars02, label: "Agents" },
  { href: BOOKMARKS_PATH, icon: Bookmark, label: "Bookmarks" },
] as const;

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
    <SidebarMenuButton
      icon={LogOut01}
      disabled={signOut.isPending}
      onClick={() => {
        signOut.mutate();
      }}
    >
      Sign out
    </SidebarMenuButton>
  );
};

const Pages = ({ current }: { current: string }) => {
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu aria-label="Pages">
      {PAGES.map(({ href, icon, label }) => (
        <SidebarMenuItem key={href}>
          <SidebarMenuButton
            icon={icon}
            isActive={
              current === href || (href !== DASHBOARD_PATH && current.startsWith(`${href}/`))
            }
            render={<Link href={href} />}
            onClick={() => {
              setOpenMobile(false);
            }}
          >
            {label}
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
};

const PagesHere = () => <Pages current={usePathname()} />;

export const AppSidebar = () => (
  <Sidebar variant="floating">
    <SidebarHeader>
      <Brand href={DASHBOARD_PATH} />
    </SidebarHeader>
    <SidebarContent>
      <SidebarGroup>
        <Suspense fallback={<Pages current="" />}>
          <PagesHere />
        </Suspense>
      </SidebarGroup>
    </SidebarContent>
    <SidebarFooter>
      <div className="flex items-center gap-1">
        <SidebarMenu aria-label="Account" className="min-w-0 flex-1">
          <SidebarMenuItem>
            <SignOut />
          </SidebarMenuItem>
        </SidebarMenu>
        <ThemeToggle />
      </div>
    </SidebarFooter>
  </Sidebar>
);
