"use client";

import { SiteCrash } from "#components/site-crash";

import "#styles/globals.css";

interface GlobalErrorProps {
  readonly error: unknown;
  readonly retry: () => void;
}

const GlobalError = ({ error, retry }: GlobalErrorProps) => (
  <html lang="en">
    <body className="bg-background text-foreground font-sans antialiased">
      <SiteCrash error={error} retry={retry} />
    </body>
  </html>
);

export default GlobalError;
