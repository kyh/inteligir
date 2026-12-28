"use client";

import { SiteCrash } from "#/components/site-crash.tsx";
import { noFlashThemeScript } from "#/lib/no-flash-theme.ts";

import "#/styles/globals.css";

interface GlobalErrorProps {
  readonly error: unknown;
  readonly retry: () => void;
}

const GlobalError = ({ error, retry }: GlobalErrorProps) => (
  <html lang="en" suppressHydrationWarning>
    <head>
      <script>{noFlashThemeScript}</script>
    </head>
    <body className="bg-background text-foreground font-sans antialiased">
      <SiteCrash error={error} retry={retry} />
    </body>
  </html>
);

export default GlobalError;
