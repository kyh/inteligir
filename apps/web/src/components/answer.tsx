import { refusalText } from "@repo/contract/rpc/refusal-text";
import { LoadingState } from "@repo/ui/ai/loading-state";
import type { UseQueryResult } from "@tanstack/react-query";

/** What a read of the server's draws: its answer, why there is none, or that it is on its way. */
export const Answer = <T,>({
  children,
  failed,
  loading,
  query,
}: {
  children: (data: T) => React.ReactNode;
  failed: string;
  loading: string;
  query: Pick<UseQueryResult<T>, "data" | "error">;
}) => {
  if (query.data !== undefined) {
    return <>{children(query.data)}</>;
  }

  if (query.error !== null) {
    return (
      <p role="alert" className="m-0 text-body text-destructive">
        {refusalText(query.error, failed)}
      </p>
    );
  }

  return <LoadingState label={loading} />;
};
