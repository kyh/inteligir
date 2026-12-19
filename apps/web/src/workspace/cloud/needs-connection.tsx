import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { LoadingState } from "@repo/ui/ai/loading-state";
import { toast } from "@repo/ui/lib/toast";
import { onlineManager, useIsMutating } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";

import { cellStanding } from "./cell-standing.ts";
import type { CellRead, CellStanding } from "./cell-standing.ts";

const subscribeOnline = (listener: () => void) => onlineManager.subscribe(listener);
const readOnline = () => onlineManager.isOnline();

export const useOnline = () => useSyncExternalStore(subscribeOnline, readOnline);

export const Unanswered = ({
  standing,
  failed,
  missing,
  loading,
}: {
  standing: Exclude<CellStanding<unknown>, { readonly kind: "answered" }>;
  failed: string;
  missing?: string;
  loading?: React.JSX.Element;
}) => {
  switch (standing.kind) {
    case "needs-connection": {
      return (
        <p className="m-0 px-3 py-2 text-body text-muted-foreground" data-needs-connection>
          {NEEDS_CONNECTION}
        </p>
      );
    }

    case "missing": {
      if (missing !== undefined) {
        return <p className="m-0 px-3 py-2 text-body text-muted-foreground">{missing}</p>;
      }

      return (
        <p className="m-0 px-3 py-2 text-body text-destructive">
          {refusalText(standing.error, failed)}
        </p>
      );
    }

    case "unreachable": {
      return (
        <p className="m-0 px-3 py-2 text-body text-destructive">
          {refusalText(standing.error, failed)}
        </p>
      );
    }

    case "loading": {
      return loading ?? <LoadingState className="px-3 py-2" label="Asking your workspace" />;
    }

    default: {
      throw new Error(`unexpected ${String(standing satisfies never)}`);
    }
  }
};

export const CellAnswer = <T,>({
  query,
  failed,
  missing,
  children,
}: {
  query: CellRead<T>;
  failed: string;
  missing?: string;
  children: (data: T) => React.ReactNode;
}) => {
  const standing = cellStanding(query);

  return standing.kind === "answered" ? (
    <>{children(standing.data)}</>
  ) : (
    <Unanswered standing={standing} failed={failed} missing={missing} />
  );
};

const PAUSED_NOTICE = "needs-connection";

export const PausedWrites = () => {
  const waiting = useIsMutating({ predicate: (mutation) => mutation.state.isPaused });
  const online = useOnline();
  const shown = waiting > 0 && !online;
  useEffect(() => {
    if (shown) {
      toast(NEEDS_CONNECTION, {
        description: "What you asked goes as soon as you're back online.",
        duration: Number.POSITIVE_INFINITY,
        id: PAUSED_NOTICE,
      });
    } else {
      toast.dismiss(PAUSED_NOTICE);
    }
  }, [shown]);

  return null;
};
