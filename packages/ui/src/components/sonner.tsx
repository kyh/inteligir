"use client";

import { AlertCircle } from "@untitledui/icons";
import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";
import type { ToasterProps } from "sonner";

export { toast } from "sonner";

const toastStyle: React.CSSProperties & Record<`--${string}`, string> = {
  "--border-radius": "var(--radius-xl)",
  "--normal-bg": "var(--surface-5)",
  "--normal-border": "var(--border)",
  "--normal-text": "var(--foreground)",
};

export const Toaster = (props: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme === "light" || theme === "dark" ? theme : "system"}
      icons={{ error: <AlertCircle className="text-destructive size-4" /> }}
      style={toastStyle}
      toastOptions={{ classNames: { toast: "font-sans! text-body! shadow-surface-5!" } }}
      {...props}
    />
  );
};
