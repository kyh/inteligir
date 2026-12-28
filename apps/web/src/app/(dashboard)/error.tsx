"use client";

import { useEffect } from "react";
import { Button } from "@repo/ui/components/button";
import { useQueryClient } from "@tanstack/react-query";

interface ErrorBoundaryProps {
  error: unknown;
  retry: () => void;
}

const DashboardError = ({ error, retry }: ErrorBoundaryProps) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="space-y-2">
        <h1 className="text-xl font-medium">Couldn&apos;t load this page</h1>
        <p className="text-muted-foreground text-sm">Something went wrong fetching your data.</p>
      </div>
      <Button
        onClick={() => {
          queryClient.removeQueries({ predicate: (query) => query.state.status === "error" });
          retry();
        }}
      >
        Try again
      </Button>
    </main>
  );
};

export default DashboardError;
