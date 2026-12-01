"use client";

import { SiteCrash } from "#components/site-crash";
import { SiteProviders } from "#components/site-providers";
import { noFlashThemeScript } from "#library/no-flash-theme";

import "#styles/globals.css";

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
      <SiteProviders>
        <SiteCrash error={error} retry={retry} />
      </SiteProviders>
    </body>
  </html>
);

export default GlobalError;
