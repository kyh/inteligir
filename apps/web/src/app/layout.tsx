import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { GlobalAlertDialog } from "@repo/ui/components/alert-dialog";
import { Toaster } from "@repo/ui/components/sonner";
import { UiProvider } from "@repo/ui/components/ui-provider";

import { ThemeProvider } from "#/components/theme-provider.tsx";
import { siteConfig } from "#/lib/site-config.ts";
import { ORPCReactProvider } from "#/orpc/react.tsx";

import "./styles/globals.css";

const inter = Inter({ axes: ["opsz"], subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  applicationName: siteConfig.name,
  description: siteConfig.description,
  icons: [
    {
      rel: "icon",
      sizes: "96x96",
      type: "image/png",
      url: "/favicon/favicon-96x96.png",
    },
    {
      rel: "icon",
      type: "image/svg+xml",
      url: "/favicon/favicon.svg",
    },
    {
      rel: "shortcut icon",
      url: "/favicon/favicon.ico",
    },
    {
      rel: "apple-touch-icon",
      sizes: "180x180",
      url: "/favicon/apple-touch-icon.png",
    },
  ],
  other: {
    "apple-mobile-web-app-title": siteConfig.name,
  },
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
};

export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
  themeColor: [
    { color: "#fafafa", media: "(prefers-color-scheme: light)" },
    { color: "#171717", media: "(prefers-color-scheme: dark)" },
  ],
};

const RootLayout = (props: LayoutProps<"/">) => (
  <html lang="en" className={inter.variable} suppressHydrationWarning>
    <body>
      <ThemeProvider>
        <UiProvider>
          <ORPCReactProvider>{props.children}</ORPCReactProvider>
          <Toaster />
          <GlobalAlertDialog />
        </UiProvider>
      </ThemeProvider>
    </body>
  </html>
);

export default RootLayout;
