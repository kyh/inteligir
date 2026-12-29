"use client";

import { Button } from "@repo/ui/components/ui/button";
import { Moon01, Sun } from "@untitledui/icons";
import { useTheme } from "next-themes";

import { useIsHydrated } from "#/lib/use-is-hydrated.ts";

export const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const isHydrated = useIsHydrated();
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => {
        setTheme(isDark ? "light" : "dark");
      }}
    >
      {isHydrated && (isDark ? <Sun /> : <Moon01 />)}
    </Button>
  );
};
