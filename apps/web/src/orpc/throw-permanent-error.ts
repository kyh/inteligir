import { isPermanentError } from "@repo/contract/client/query-retry";

interface SettledQuery {
  error: Error | null;
  isFetching: boolean;
}

/**
 * A suspense query keeps showing cached data when a refetch fails. That suits a network fault, but a
 * permanent answer (signed out) has to reach the error page, because a kept page never expires
 * by itself.
 */
export const throwPermanentError = <TQuery extends SettledQuery>(query: TQuery) => {
  if (query.error && !query.isFetching && isPermanentError(query.error)) {
    throw query.error;
  }

  return query;
};
