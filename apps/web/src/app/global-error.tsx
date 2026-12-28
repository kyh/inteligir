"use client";

import { useEffect } from "react";

import { ThemeProvider } from "#/components/theme-provider.tsx";

import "./styles/globals.css";

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

const GlobalError = ({ error, retry }: GlobalErrorProps) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground font-sans antialiased">
        <ThemeProvider>
          <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8 text-center">
            <div className="space-y-2">
              <h1 className="text-xl font-medium">Something went wrong</h1>
              <p className="text-muted-foreground text-sm">The application failed to load.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                retry();
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/80 inline-flex h-9 items-center rounded-md px-4 text-sm font-medium transition-colors"
            >
              Try again
            </button>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
};

export default GlobalError;
