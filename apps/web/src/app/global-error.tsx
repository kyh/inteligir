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
      <body>
        <ThemeProvider>
          <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8 text-center">
            <div className="space-y-2">
              <h1 className="text-title text-strong">Something went wrong</h1>
              <p className="text-muted-foreground">The application failed to load.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                retry();
              }}
              className="bg-foreground text-background inline-flex h-9 cursor-pointer items-center rounded-lg px-4"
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
