import { Button } from "@repo/ui/components/button";
import { useEffect } from "react";

interface SiteCrashProps {
  readonly error: unknown;
  readonly retry: () => void;
}

export const SiteCrash = ({ error, retry }: SiteCrashProps) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="max-w-lg space-y-3">
        <h1 className="text-title font-semibold">Something went wrong showing this page.</h1>
        <p className="text-subtitle text-muted-foreground">Try again, or reload the page.</p>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={retry}>
            Try again
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              window.location.reload();
            }}
          >
            Reload
          </Button>
        </div>
      </div>
    </main>
  );
};
