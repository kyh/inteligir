import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { LoadingState } from "@repo/ui/ai/loading-state";
import { toast } from "@repo/ui/lib/toast";
import { onlineManager, useIsMutating } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";

import { readStatus } from "./read-status.ts";
import type { WorkspaceRead, ReadStatus } from "./read-status.ts";

const subscribeOnline = (listener: () => void) => onlineManager.subscribe(listener);
const readOnline = () => onlineManager.isOnline();

export const useOnline = () => useSyncExternalStore(subscribeOnline, readOnline);

export const Unanswered = ({
  status,
  failed,
  missing,
  loading,
}: {
  status: Exclude<ReadStatus<unknown>, { readonly kind: "answered" }>;
  failed: string;
  missing?: string;
  loading?: React.JSX.Element;
}) => {
  switch (status.kind) {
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
          {refusalText(status.error, failed)}
        </p>
      );
    }

    case "unreachable": {
      return (
        <p className="m-0 px-3 py-2 text-body text-destructive">
          {refusalText(status.error, failed)}
        </p>
      );
    }

    case "loading": {
      return loading ?? <LoadingState className="px-3 py-2" label="Asking your workspace" />;
    }

    default: {
      throw new Error(`unexpected ${String(status satisfies never)}`);
    }
  }
};

export const WorkspaceAnswer = <T,>({
  query,
  failed,
  missing,
  loading,
  children,
}: {
  query: WorkspaceRead<T>;
  failed: string;
  missing?: string;
  loading?: React.JSX.Element;
  children: (data: T) => React.ReactNode;
}) => {
  const status = readStatus(query);

  return status.kind === "answered" ? (
    <>{children(status.data)}</>
  ) : (
    <Unanswered status={status} failed={failed} missing={missing} loading={loading} />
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
