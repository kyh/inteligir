import { useSuspenseQuery } from "@tanstack/react-query";

import { orpc } from "#/orpc/browser.ts";
import { throwPermanentError } from "#/orpc/throw-permanent-error.ts";

const WAITING_READ_MS = 3000;

/** The vault as the dashboard shows it. Reads again while a device is still to connect. */
export const useOverview = () => {
  const { data } = throwPermanentError(
    useSuspenseQuery(
      orpc.vault.overview.queryOptions({
        refetchInterval: ({ state }) =>
          state.data?.keys.some(({ kind, usedAt }) => kind === "sync" && usedAt === null) === true
            ? WAITING_READ_MS
            : false,
      }),
    ),
  );

  return data;
};
